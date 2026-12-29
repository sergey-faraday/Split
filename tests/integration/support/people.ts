/**
 * Test people and the group from the assignment.
 *
 * @module tests/integration/support/people
 */
import { randomUUID } from "node:crypto"
import { eq } from "drizzle-orm"
import type { AddExpenseInput } from "@/contract/schemas"
import type { GroupView } from "@/contract/views"
import { register } from "@/server/actions/auth"
import { createGroup } from "@/server/actions/groups"
import { join, openInvite, reissueInvite } from "@/server/actions/invites"
import { addExpense } from "@/server/actions/ledger"
import { readGroup } from "@/server/dal/access"
import { describeInvite, loadInvite } from "@/server/dal/invites"
import { loadGroup } from "@/server/dal/journal"
import { db } from "@/server/db/client"
import { users } from "@/server/db/schema"
import { as, openBrowser, type TestBrowser } from "./browser"

/** A registered person with an own browser. */
export interface Person {
  id: string
  name: string
  email: string
  browser: TestBrowser
}

export const PASSWORD = "длинный тестовый пароль"

/** Registers a person through the real action. */
export async function newPerson(name: string): Promise<Person> {
  const person = { browser: openBrowser() }
  const email = `${randomUUID()}@test.local`
  await as(person, () => register({ name, email, password: PASSWORD }))
  const [row] = await db().select().from(users).where(eq(users.email, email))
  return { ...person, id: row!.id, name, email }
}

/** Creates a group and returns its id. */
export async function newGroup(creator: Person, countKopecks = false): Promise<string> {
  const key = randomUUID()
  await as(creator, () =>
    createGroup({ key, name: `Группа ${creator.name}`, countKopecks })
  )
  return key
}

/** Token of the working invite link of a group. */
export async function inviteToken(member: Person, groupId: string): Promise<string> {
  const invite = await readGroup(member.id, groupId, (ctx) => loadInvite(ctx, 1))
  if (invite.status !== "active") throw new Error(`Invite is ${invite.status}`)
  return invite.url.split("#")[1]!
}

/** Id of the invite with the given token, the way the join page learns it. */
export async function inviteId(token: string): Promise<string> {
  return (await describeInvite(token, null)).id ?? randomUUID()
}

/** Opens a link and presses "Join". A member of the group is taken to it at once. */
export async function joinBy(person: Person, token: string) {
  const opened = await as(person, () => openInvite({ token }))
  if (opened.kind === "redirect") return opened
  const invite = await inviteId(token)
  return as(person, () => join({ invite }))
}

/** Replaces the invite link of a group the way its creator does it on the members page. */
export async function reissueBy(person: Person, groupId: string) {
  const invite = await readGroup(person.id, groupId, (ctx) => loadInvite(ctx, 1))
  const previous = "id" in invite ? invite.id : randomUUID()
  return as(person, () => reissueInvite({ groupId, previous }))
}

/** Reads a group as one of its members. */
export const view = (member: Person, groupId: string): Promise<GroupView> =>
  readGroup(member.id, groupId, loadGroup)

/** Balances of a group in join order, in roubles. */
export async function balances(member: Person, groupId: string): Promise<number[]> {
  const group = await view(member, groupId)
  return group.state.members.map((row) => row.balance / 100)
}

/** Input of an expense with defaults: 6 000 ₽ paid by member 1 and shared by 1 and 3. */
export function expenseInput(
  groupId: string,
  fields: Partial<AddExpenseInput> = {}
): AddExpenseInput {
  return {
    groupId,
    key: randomUUID(),
    title: "Ужин",
    amount: "6000",
    category: "food",
    payer: 1,
    split: { mode: "equal", members: [1, 3] },
    ...fields,
  }
}

/** The trip to Minsk: three friends, three expenses, and Eva, who has her own group. */
export async function trip() {
  const [sasha, petya, dima, eva] = (await Promise.all(
    ["Саша", "Петя", "Дима", "Ева"].map(newPerson)
  )) as [Person, Person, Person, Person]
  const a = await newGroup(sasha)
  const token = await inviteToken(sasha, a)
  await joinBy(petya, token)
  await joinBy(dima, token)

  const add = async (author: Person, fields: Partial<AddExpenseInput>) => {
    const outcome = await as(author, () => addExpense(expenseInput(a, fields)))
    if (outcome.kind !== "ok") throw new Error(JSON.stringify(outcome))
    return outcome.data.id
  }
  const dinner = await add(sasha, {})
  const tickets = await add(petya, {
    title: "Билеты",
    category: "transport",
    payer: 2,
    split: { mode: "equal", members: [2, 1] },
  })
  const taxi = await add(dima, {
    title: "Такси",
    category: "transport",
    amount: "1500",
    payer: 3,
    split: {
      mode: "manual",
      shares: [
        { member: 3, amount: "500" },
        { member: 2, amount: "1000" },
      ],
    },
  })
  const b = await newGroup(eva)
  const invite = await inviteId(token)
  return { sasha, petya, dima, eva, a, b, token, invite, dinner, tickets, taxi }
}

/** Counts of all journal rows of a group: a refused action must not change them. */
export async function journalSize(member: Person, groupId: string) {
  const group = await view(member, groupId)
  const voided = [...group.expenses, ...group.transfers].filter((record) => record.voided)
  return [
    group.expenses.length,
    group.transfers.length,
    voided.length,
    group.members.length,
  ]
}
