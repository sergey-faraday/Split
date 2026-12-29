/**
 * People and groups that are written straight to the database of the run. Registering three people
 * and typing three expenses takes seconds, so only the tests about these forms do it by hand: see
 * `scenario.spec.ts` and `accounts.spec.ts`.
 *
 * The rows are the same as after the forms: the checks of the schema and the sum of shares apply.
 *
 * @module tests/e2e/support/prepared
 */
import { createHash, randomBytes, randomUUID } from "node:crypto"
import { hash } from "@node-rs/argon2"
import type { Browser } from "@playwright/test"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import type { CategoryId } from "@/contract/categories"
import { INVITE_MAX_JOINS } from "@/core/limits"
import {
  expenses,
  expenseShares,
  groups,
  invites,
  memberships,
  sessions,
  users,
} from "@/server/db/schema"
import { testDatabaseUrl } from "../../support/database"
import { PASSWORD, Person } from "./people"
import { DATABASE, ORIGIN } from "./server"

/** An expense that is already in the journal. Roubles; people are places in the group from 1. */
export interface ReadyExpense {
  title: string
  category: CategoryId
  payer: number
  /** Who has recorded it. The payer, when it is not given. */
  author?: number
  /** Share of every participant. Equal ones are shown by the form as an equal split. */
  shares: Record<number, number>
}

const HOUR = 3_600_000
const pool = new Pool({
  connectionString: testDatabaseUrl(DATABASE),
  max: 2,
  allowExitOnIdle: true,
})
const db = drizzle(pool)

/** One hash for all people of a worker: hashing is slow on purpose. */
let passwordHash: Promise<string> | undefined

/** Opens a browser in which a new person has just registered. */
export async function newPerson(browser: Browser, name: string): Promise<Person> {
  const email = `${randomUUID()}@test.local`
  passwordHash ??= hash(PASSWORD)
  const values = { name, email, passwordHash: await passwordHash }
  const [user] = await db.insert(users).values(values).returning({ id: users.id })
  const token = randomBytes(32).toString("base64url")
  await db.insert(sessions).values({
    tokenHash: createHash("sha256").update(token).digest("hex"),
    userId: user!.id,
    expiresAt: new Date(Date.now() + HOUR),
  })
  const context = await browser.newContext()
  await context.addCookies([{ name: "session", value: token, url: ORIGIN }])
  return new Person(name, email, await context.newPage(), user!.id)
}

/** Opens browsers for several people. */
export const newPeople = <const Names extends readonly string[]>(
  browser: Browser,
  ...names: Names
) =>
  Promise.all(names.map((name) => newPerson(browser, name))) as Promise<{
    [K in keyof Names]: Person
  }>

/**
 * Creates a group with its members and expenses.
 *
 * @param people - The first one is the creator.
 * @returns Path of its page.
 */
export async function newGroup(
  name: string,
  people: readonly Person[],
  journal: readonly ReadyExpense[] = [],
  { kopecks = false } = {}
): Promise<string> {
  const groupId = randomUUID()
  await db.transaction(async (tx) => {
    await tx.insert(groups).values({ id: groupId, name, amountStep: kopecks ? 1 : 100 })
    await tx.insert(memberships).values(
      people.map((person, i) => ({
        groupId,
        memberNo: i + 1,
        userId: person.id,
        name: person.name,
        isCreator: i === 0,
      }))
    )
    await tx.insert(invites).values({
      groupId,
      token: randomBytes(32).toString("base64url"),
      expiresAt: new Date(Date.now() + HOUR),
      maxJoins: INVITE_MAX_JOINS,
      joins: people.length - 1,
    })
    for (const [i, { title, category, payer, author, shares }] of journal.entries()) {
      const parts = Object.entries(shares).map(([no, roubles]) => ({
        memberNo: Number(no),
        amount: Math.round(roubles * 100),
      }))
      const equal = parts.every((part) => part.amount === parts[0]!.amount)
      const [saved] = await tx
        .insert(expenses)
        .values({
          groupId,
          title,
          category,
          amount: parts.reduce((sum, part) => sum + part.amount, 0),
          payerNo: payer,
          authorNo: author ?? payer,
          splitMode: equal ? "equal" : "manual",
          key: randomUUID(),
          // A second apart: the history keeps the order of the list.
          createdAt: new Date(Date.now() - (journal.length - i) * 1_000),
        })
        .returning({ id: expenses.id })
      await tx
        .insert(expenseShares)
        .values(parts.map((part) => ({ ...part, expenseId: saved!.id, groupId })))
    }
  })
  return `/g/${groupId}`
}

/** Саша, Петя and Дима in one group with the three expenses of the assignment. */
export async function minskTrip(browser: Browser) {
  const [sasha, petya, dima] = await newPeople(browser, "Саша", "Петя", "Дима")
  const group = await newGroup(
    "Поездка в Минск",
    [sasha, petya, dima],
    [
      { title: "Ужин", category: "food", payer: 1, shares: { 1: 3_000, 3: 3_000 } },
      {
        title: "Билеты",
        category: "transport",
        payer: 2,
        shares: { 2: 3_000, 1: 3_000 },
      },
      { title: "Такси", category: "transport", payer: 3, shares: { 3: 500, 2: 1_000 } },
    ]
  )
  return { sasha, petya, dima, group }
}
