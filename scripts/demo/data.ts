/**
 * Demo data: the example from the assignment. Three friends, one trip, three expenses.
 *
 * Everything goes through the same data layer as the site, so the demo group is also a check that
 * the numbers of the assignment come out right.
 *
 * @module scripts/demo/data
 */
import assert from "node:assert/strict"
import { randomBytes, randomUUID } from "node:crypto"
import { and, asc, between, desc, eq, inArray, lt, sql } from "drizzle-orm"
import type { AddExpenseInput } from "@/contract/schemas"
import type { GroupView } from "@/contract/views"
import { hashPassword } from "@/server/auth/password"
import type { CurrentUser } from "@/server/auth/session"
import { mutateGroup, readGroup } from "@/server/dal/access"
import { saveExpense } from "@/server/dal/expenses"
import { createGroup, listGroups } from "@/server/dal/groups"
import { joinGroup, loadInvite } from "@/server/dal/invites"
import { loadGroup } from "@/server/dal/journal"
import { registerUser } from "@/server/dal/users"
import { db, type Db } from "@/server/db/client"
import {
  expenses,
  expenseShares,
  expenseVoids,
  groups,
  invites,
  memberships,
  sessions,
  transfers,
  transferVoids,
  users,
} from "@/server/db/schema"
import { DEMO_IDS, nextDemoId } from "./id"

const [SASHA, PETYA, DIMA] = [1, 2, 3] as const

/** Demo accounts in the order in which they join the group. */
export const PEOPLE = [
  { name: "Саша", email: "sasha@demo.local" },
  { name: "Петя", email: "petya@demo.local" },
  { name: "Дима", email: "dima@demo.local" },
]
const EMAILS = PEOPLE.map((person) => person.email)

/** Expenses of the assignment, in the order in which they happened. */
const EXPENSES: Omit<AddExpenseInput, "groupId" | "key">[] = [
  {
    title: "Ужин",
    amount: "6000",
    category: "food",
    payer: SASHA,
    split: { mode: "equal", members: [SASHA, DIMA] },
  },
  {
    title: "Билеты",
    amount: "6000",
    category: "transport",
    payer: PETYA,
    split: { mode: "equal", members: [PETYA, SASHA] },
  },
  {
    title: "Такси",
    amount: "1500",
    category: "transport",
    payer: DIMA,
    split: {
      mode: "manual",
      shares: [
        { member: DIMA, amount: "500" },
        { member: PETYA, amount: "1000" },
      ],
    },
  },
]

/** Demo accounts and their group, as the script leaves them. */
export interface DemoAccess {
  password: string
  groupId: string
}

/**
 * `ready`: as in the assignment. `changed`: complete, but used since. `joined`: new members.
 * `no_group`: the accounts are there without a group of this script, for example in a database
 * of an older version, where the demo group had an ordinary id. `others`: their other groups.
 */
export type DemoState =
  | { kind: "absent" }
  | { kind: "ready"; groupId: string }
  | { kind: "changed"; groupId: string; joined: number }
  | { kind: "no_group"; others: number }
  | { kind: "incomplete"; missing: string[] }

const isDemoGroup = between(groups.id, ...DEMO_IDS)

/** Tells whether the group shows exactly the numbers of the assignment. */
const isOriginal = ({ state, expenses, transfers }: GroupView) =>
  expenses.length === EXPENSES.length &&
  transfers.length === 0 &&
  state.total === 1_350_000 &&
  state.members.map((member) => member.balance).join() === "0,200000,-200000" &&
  state.plan.length === 1

/** Finds demo accounts in the order of {@link PEOPLE}. */
async function findPeople(): Promise<(CurrentUser | undefined)[]> {
  const rows = await db().select().from(users).where(inArray(users.email, EMAILS))
  return EMAILS.map((email) => rows.find((row) => row.email === email))
}

/** Looks at the demo data without changing them. */
export async function inspectDemo(): Promise<DemoState> {
  const people = await findPeople()
  const missing = EMAILS.filter((_, i) => !people[i]).map((email) => `учётка ${email}`)
  if (missing.length === EMAILS.length) return { kind: "absent" }
  if (missing.length > 0) return { kind: "incomplete", missing }

  const [newest] = await db()
    .select({ id: groups.id })
    .from(groups)
    .innerJoin(memberships, eq(memberships.groupId, groups.id))
    .where(and(isDemoGroup, eq(memberships.userId, people[0]!.id)))
    .orderBy(desc(groups.id))
    .limit(1)
  if (!newest) {
    return { kind: "no_group", others: (await listGroups(people[0]!.id)).length }
  }

  const groupId = newest.id
  const group = await readGroup(people[0]!.id, groupId, loadGroup)
  if (isOriginal(group)) return { kind: "ready", groupId }
  // Corrected and voided expenses stay in the journal, so a title is lost only with its record.
  const titles = new Set(group.expenses.map((expense) => expense.title))
  const lost = [
    ...PEOPLE.slice(group.members.length).map(({ name }) => `участник ${name}`),
    ...EXPENSES.filter(({ title }) => !titles.has(title)).map(
      ({ title }) => `расход «${title}»`
    ),
  ]
  if (lost.length > 0) return { kind: "incomplete", missing: lost }
  return { kind: "changed", groupId, joined: group.members.length - PEOPLE.length }
}

/** Password for the demo accounts: the given one or a random one. */
const choosePassword = () =>
  process.env.DEMO_PASSWORD || randomBytes(12).toString("base64url")

/**
 * Lets one command prepare the demo data at a time. The second one fails at once: waiting would
 * only make the password and the address printed by the first one useless.
 */
async function alone<T>(work: () => Promise<T>): Promise<T> {
  return db().transaction(async (tx) => {
    await tx.execute(sql`set local idle_in_transaction_session_timeout = 0`)
    const { rows } = await tx.execute<{ free: boolean }>(
      sql`select pg_try_advisory_xact_lock(hashtextextended('sochtemsya-demo', 0)) as free`
    )
    if (!rows[0]!.free) {
      throw new Error("Демо-данные уже готовит другая команда. Дождитесь её завершения")
    }
    return work()
  })
}

/** Id higher than any demo group has now. A reset deletes old groups only after a new one. */
async function chooseGroupId(): Promise<string> {
  const [last] = await db()
    .select({ id: groups.id })
    .from(groups)
    .where(isDemoGroup)
    .orderBy(desc(groups.id))
    .limit(1)
  return nextDemoId(last?.id)
}

/**
 * Creates the group with its expenses for three registered people and checks the numbers.
 *
 * @returns Id of the group.
 */
async function createDemoGroup(
  people: readonly CurrentUser[],
  key: string
): Promise<string> {
  const [sasha, ...friends] = people
  const groupId = await createGroup(sasha!, {
    key,
    name: "Поездка в Минск",
    countKopecks: false,
  })
  const invite = await readGroup(sasha!.id, groupId, (ctx) => loadInvite(ctx, 1))
  assert(invite.status === "active")
  const token = invite.url.split("#")[1]!
  for (const friend of friends) await joinGroup(friend, token, invite.id)
  for (const expense of EXPENSES) {
    await mutateGroup(people[expense.payer - 1]!.id, groupId, (ctx) =>
      saveExpense(ctx, { ...expense, key: randomUUID() })
    )
  }
  const group = await readGroup(sasha!.id, groupId, loadGroup)
  assert(isOriginal(group), "Расчёт демо-группы не совпал с заданием")
  return groupId
}

/** Creates the accounts, the group and the expenses in an empty database. */
export const seedDemo = (): Promise<DemoAccess> =>
  alone(async () => {
    const password = choosePassword()
    const key = await chooseGroupId()
    const people = []
    for (const person of PEOPLE) people.push(await registerUser({ ...person, password }))
    return { password, groupId: await createDemoGroup(people, key) }
  })

/**
 * Creates the group for accounts that are already there. Their passwords, sessions and other
 * groups stay as they are. Another command may have done it since the caller looked, so the
 * state is read again under the lock.
 *
 * @returns Id of the group, the one that is already there if any.
 */
export const addDemoGroup = (): Promise<string> =>
  alone(async () => {
    const state = await inspectDemo()
    if ("groupId" in state) return state.groupId
    assert(state.kind === "no_group", "Демо-данные созданы не полностью")
    const people = (await findPeople()).filter((person) => person !== undefined)
    return createDemoGroup(people, await chooseGroupId())
  })

/**
 * Deletes the groups created by this script before the given one. A group that somebody else has
 * joined stays, and so do the groups that the demo accounts have created by hand.
 */
async function deleteOlderGroups(tx: Db, newest: string): Promise<void> {
  // The only place that deletes a journal, see drizzle/0003_journal_guard.sql.
  await tx.execute(sql`set local sochtemsya.maintenance = 'on'`)
  // The same lock as for every change of a group: nobody joins it or writes to it after the
  // check of its members. Those who wait find no group and get the usual refusal.
  const locked = await tx
    .select({ id: groups.id })
    .from(groups)
    .where(and(isDemoGroup, lt(groups.id, newest)))
    .orderBy(asc(groups.id))
    .for("update")
  if (locked.length === 0) return
  const found = await tx
    .select({ id: memberships.groupId })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .where(
      inArray(
        memberships.groupId,
        locked.map((row) => row.id)
      )
    )
    .groupBy(memberships.groupId)
    .having(sql`bool_and(${inArray(users.email, EMAILS)})`)
  const ids = found.map((row) => row.id)
  if (ids.length === 0) return
  for (const table of [
    transferVoids,
    transfers,
    expenseVoids,
    expenseShares,
    expenses,
    invites,
    memberships,
  ]) {
    await tx.delete(table).where(inArray(table.groupId, ids))
  }
  await tx.delete(groups).where(inArray(groups.id, ids))
}

/**
 * Brings the demo data back to the assignment, whatever has happened to them. Changes the
 * password and signs the demo accounts out.
 *
 * The new group is prepared next to the old one. The passwords, the sessions and the old groups
 * change together in the last transaction, so an interrupted command leaves the former access
 * working. The highest id never disappears, and an old address cannot lead to a new group.
 */
export const resetDemo = (): Promise<DemoAccess> =>
  alone(async () => {
    const password = choosePassword()
    const hashes = await Promise.all(PEOPLE.map(() => hashPassword(password)))
    const people: CurrentUser[] = []
    for (const [i, known] of (await findPeople()).entries()) {
      people.push(known ?? (await registerUser({ ...PEOPLE[i]!, password })))
    }
    const groupId = await createDemoGroup(people, await chooseGroupId())
    await db().transaction(async (tx) => {
      await deleteOlderGroups(tx, groupId)
      for (const [i, { id }] of people.entries()) {
        await tx.update(users).set({ passwordHash: hashes[i]! }).where(eq(users.id, id))
        await tx.delete(sessions).where(eq(sessions.userId, id))
      }
    })
    return { password, groupId }
  })
