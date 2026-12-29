/** Demo data: created once, checked on a repeated run, restored without touching anybody else. */
import { eq, inArray, sql, type SQL } from "drizzle-orm"
import { Client } from "pg"
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest"
import { login } from "@/server/actions/auth"
import { addExpense, voidExpense } from "@/server/actions/ledger"
import { addExpenseSchema } from "@/contract/schemas"
import * as passwords from "@/server/auth/password"
import { getUser } from "@/server/auth/session"
import { mutateGroup } from "@/server/dal/access"
import { saveExpense } from "@/server/dal/expenses"
import { listGroups } from "@/server/dal/groups"
import { AccessDenied } from "@/server/dal/refusal"
import { db, type Db } from "@/server/db/client"
import { groups, memberships, sessions, users } from "@/server/db/schema"
import {
  addDemoGroup,
  inspectDemo,
  PEOPLE,
  resetDemo,
  seedDemo,
} from "../../scripts/demo/data"
import { DEMO_IDS } from "../../scripts/demo/id"
import { as, openBrowser } from "./support/browser"
import {
  expenseInput,
  inviteToken,
  joinBy,
  journalSize,
  newGroup,
  newPerson,
  trip,
  view,
  type Person,
} from "./support/people"

const emails = PEOPLE.map((person) => person.email)

/** Deletes groups with everything in them. Needs the maintenance mode of the journal. */
async function deleteGroups(tx: Db, condition: SQL) {
  const found = await tx.select({ id: groups.id }).from(groups).where(condition)
  for (const { id } of found) {
    for (const table of [
      "transfer_voids",
      "transfers",
      "expense_voids",
      "expense_shares",
      "expenses",
      "invites",
      "memberships",
    ]) {
      await tx.execute(sql`delete from ${sql.identifier(table)} where group_id = ${id}`)
    }
    await tx.execute(sql`delete from groups where id = ${id}`)
  }
}

/** Removes the demo accounts with all their groups, so every test starts without them. */
async function forgetDemo() {
  await db().transaction(async (tx) => {
    await tx.execute(sql`set local sochtemsya.maintenance = 'on'`)
    const accounts = tx
      .select({ id: users.id })
      .from(users)
      .where(inArray(users.email, emails))
    const theirs = tx
      .select({ id: memberships.groupId })
      .from(memberships)
      .where(inArray(memberships.userId, accounts))
    await deleteGroups(tx, inArray(groups.id, theirs))
    await tx.delete(sessions).where(inArray(sessions.userId, accounts))
    await tx.delete(users).where(inArray(users.email, emails))
  })
}

/** Signs a demo person in, which also proves the password. */
async function enter(i: number, password: string): Promise<Person> {
  const { name, email } = PEOPLE[i]!
  const browser = openBrowser()
  const outcome = await as({ browser }, () => login({ email, password }))
  expect(outcome.kind).toBe("redirect")
  const [row] = await db().select().from(users).where(eq(users.email, email))
  return { id: row!.id, name, email, browser }
}

/** Does something before the given query is sent, once. */
function before(start: string, count: number, act: () => Promise<void>) {
  const query = Client.prototype.query as (...args: unknown[]) => Promise<unknown>
  let seen = 0
  vi.spyOn(Client.prototype, "query").mockImplementation(function (
    this: Client,
    ...args: unknown[]
  ) {
    const text = (args[0] as { text?: string }).text ?? String(args[0])
    if (!text.startsWith(start) || ++seen !== count) return query.apply(this, args)
    return act().then(() => query.apply(this, args))
  })
}

/** Breaks the connection before the given query, the way a killed process would. */
const interruptBefore = (start: string, count: number) =>
  before(start, count, () => Promise.reject(new Error("Прервано")))

/** Stops a reset before the given query. The returned function lets it go on. */
async function resetUntil(start: string) {
  const [reached, released] = [
    Promise.withResolvers<void>(),
    Promise.withResolvers<void>(),
  ]
  before(start, 1, () => {
    reached.resolve()
    return released.promise
  })
  const reset = resetDemo()
  // A test that fails in between must not leave the reset hanging for the next one.
  onTestFinished(async () => {
    released.resolve()
    await reset.catch(() => {})
  })
  await Promise.race([reached.promise, reset])
  return () => {
    released.resolve()
    return reset
  }
}

/** Waits until so many requests stand in the queue for a lock. */
const waitForLocks = (count: number) =>
  vi.waitFor(async () => {
    const { rows } = await db().execute(sql`select 1 from pg_stat_activity
      where datname = current_database() and wait_event_type = 'Lock'`)
    expect(rows).toHaveLength(count)
  })

beforeEach(forgetDemo)
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe("demo data", () => {
  it("are created with a working password and recognised on the next run", async () => {
    expect(await inspectDemo()).toEqual({ kind: "absent" })
    const { password, groupId } = await seedDemo()
    const sasha = await enter(0, password)
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId })

    const { expenses } = await view(sasha, groupId)
    await as(sasha, () => voidExpense({ groupId, expenseId: expenses[0]!.id }))
    expect(await inspectDemo()).toEqual({ kind: "changed", groupId, joined: 0 })
  })

  it("say that somebody has joined, and keep the group of that person", async () => {
    const { password, groupId } = await seedDemo()
    const sasha = await enter(0, password)
    const guest = await newPerson("Ира")
    await joinBy(guest, await inviteToken(sasha, groupId))
    expect(await inspectDemo()).toEqual({ kind: "changed", groupId, joined: 1 })

    const next = await resetDemo()
    expect(next.groupId).not.toBe(groupId)
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId: next.groupId })
    expect((await view(guest, groupId)).members).toHaveLength(4)
  })

  it("leave a group that a demo account has created by hand", async () => {
    const { password, groupId } = await seedDemo()
    const sasha = await enter(0, password)
    const own = await newGroup(sasha)
    const input = expenseInput(own, { split: { mode: "equal", members: [1] } })
    expect(await as(sasha, () => addExpense(input))).toMatchObject({ kind: "ok" })

    await resetDemo()
    const last = await resetDemo()
    expect(await journalSize(sasha, own)).toEqual([1, 0, 0, 1])
    expect((await listGroups(sasha.id)).map((group) => group.id).sort()).toEqual(
      [own, last.groupId].sort()
    )
    // An old address never shows the new group.
    await expect(view(sasha, groupId)).rejects.toThrow()
  })

  describe("when somebody arrives during a reset", () => {
    /** The group before the reset, a guest with its link, and a member who adds an expense. */
    async function arrivals() {
      const { password, groupId } = await seedDemo()
      const petya = await enter(1, password)
      const guest = await newPerson("Ира")
      const token = await inviteToken(petya, groupId)
      return {
        groupId,
        petya,
        guest,
        joining: () => joinBy(guest, token),
        // The reset signs Петя out, so the expense goes straight to the data layer.
        adding: () =>
          mutateGroup(petya.id, groupId, (ctx) =>
            saveExpense(ctx, addExpenseSchema.parse(expenseInput(groupId)))
          ),
      }
    }

    it("keep the group with the person and the expense that came in time", async () => {
      const { groupId, guest, joining, adding } = await arrivals()
      // The new group is ready, the old one is not locked yet.
      const goOn = await resetUntil("set local sochtemsya.maintenance")
      expect(await joining()).toEqual({ kind: "redirect", to: `/g/${groupId}` })
      await adding()
      const next = await goOn()
      const kept = await view(guest, groupId)
      expect([kept.members.length, kept.expenses.length]).toEqual([4, 4])
      expect(await inspectDemo()).toEqual({ kind: "ready", groupId: next.groupId })
    })

    it("refuse those who came when the group was being deleted", async () => {
      const { groupId, petya, guest, joining, adding } = await arrivals()
      const goOn = await resetUntil('delete from "transfer_voids"')
      const late = Promise.allSettled([joining(), adding()])
      await waitForLocks(2)
      const next = await goOn()
      const [joined, added] = await late
      expect(joined).toMatchObject({ value: { kind: "refused", code: "invite_invalid" } })
      expect(added).toMatchObject({ reason: expect.any(AccessDenied) })
      await expect(view(petya, groupId)).rejects.toThrow(AccessDenied)
      expect(await listGroups(guest.id)).toEqual([])
      expect(await inspectDemo()).toEqual({ kind: "ready", groupId: next.groupId })
    })
  })

  it("are prepared by one command at a time", async () => {
    await seedDemo()
    const goOn = await resetUntil('insert into "expenses"')
    for (const command of [resetDemo, seedDemo, addDemoGroup]) {
      await expect(command()).rejects.toThrow("Демо-данные уже готовит другая команда")
    }
    const { password, groupId } = await goOn()
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId })
    const dima = await enter(2, password)
    const { expenses, transfers, state } = await view(dima, groupId)
    expect([expenses.length, transfers.length, state.total]).toEqual([3, 0, 1_350_000])
    expect(await listGroups(dima.id)).toHaveLength(1)
  })

  it("keep the former access until the new one is complete", async () => {
    vi.stubEnv("DEMO_PASSWORD", "")
    const { password, groupId } = await seedDemo()
    const people = await Promise.all([0, 1, 2].map((i) => enter(i, password)))
    const stops: [string, number][] = [
      ['insert into "expenses"', 2],
      ['delete from "groups"', 1],
      ['update "users"', 1],
      ['update "users"', 2],
      ['update "users"', 3],
      ['delete from "sessions"', 3],
    ]
    for (const [start, count] of stops) {
      interruptBefore(start, count)
      await expect(resetDemo(), `${start} ${count}`).rejects.toMatchObject({
        cause: { message: "Прервано" },
      })
      vi.restoreAllMocks()
      for (const [i, person] of people.entries()) {
        const session = await as(person, async () => ({
          ok: true,
          data: await getUser(),
        }))
        expect(session, `${start} ${count}`).toMatchObject({ data: { id: person.id } })
        await enter(i, password)
        expect((await view(person, groupId)).expenses).toHaveLength(3)
      }
    }
    const next = await resetDemo()
    for (const i of [0, 1, 2]) await enter(i, next.password)
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId: next.groupId })
    // The unfinished groups of the interrupted runs are gone together with the old one.
    expect(await listGroups(people[0]!.id)).toHaveLength(1)
  })

  it("never give an old address to a new group, even after an interruption", async () => {
    const first = await seedDemo()
    vi.spyOn(passwords, "hashPassword").mockRejectedValueOnce(new Error("Выключили"))
    await expect(resetDemo()).rejects.toThrow("Выключили")
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId: first.groupId })
    expect((await resetDemo()).groupId).not.toBe(first.groupId)
  })

  it("get a group of their own next to the group of an older version", async () => {
    const { password } = await seedDemo()
    const sasha = await enter(0, password)
    const petya = await enter(1, password)
    const old = await newGroup(sasha)
    await joinBy(petya, await inviteToken(sasha, old))
    await db().transaction(async (tx) => {
      // As before the update: the accounts and a group with an ordinary id, no marked ones.
      await tx.execute(sql`set local sochtemsya.maintenance = 'on'`)
      await deleteGroups(tx, sql`${groups.id} between ${DEMO_IDS[0]} and ${DEMO_IDS[1]}`)
    })
    expect(await inspectDemo()).toEqual({ kind: "no_group", others: 1 })
    const groupId = await addDemoGroup()
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId })
    // A second command has seen "no group" as well, but comes later: it adds nothing.
    expect(await addDemoGroup()).toBe(groupId)
    expect(await listGroups(sasha.id)).toHaveLength(2)
    expect((await enter(0, password)).id).toBe(sasha.id)
  })

  it("name what is missing after an interrupted run", async () => {
    await seedDemo()
    const sessions = db().delete(users)
    await expect(sessions.where(eq(users.email, emails[2]!))).rejects.toThrow()
    await db().transaction(async (tx) => {
      await tx.execute(sql`set local sochtemsya.maintenance = 'on'`)
      const taxi = sql`select e.id from expenses e
        join memberships m on m.group_id = e.group_id join users u on u.id = m.user_id
        where e.title = 'Такси' and u.email = ${emails[0]}`
      const { rows } = await tx.execute<{ id: string }>(taxi)
      for (const { id } of rows) {
        await tx.execute(sql`delete from expense_shares where expense_id = ${id}`)
        await tx.execute(sql`delete from expenses where id = ${id}`)
      }
    })
    expect(await inspectDemo()).toEqual({
      kind: "incomplete",
      missing: ["расход «Такси»"],
    })
    const { groupId } = await resetDemo()
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId })
  })

  it("finish accounts that were created without the group", async () => {
    const { registerUser } = await import("@/server/dal/users")
    await registerUser({ ...PEOPLE[0]!, password: "первый пароль демо" })
    expect(await inspectDemo()).toEqual({
      kind: "incomplete",
      missing: ["учётка petya@demo.local", "учётка dima@demo.local"],
    })
    await registerUser({ ...PEOPLE[1]!, password: "первый пароль демо" })
    await registerUser({ ...PEOPLE[2]!, password: "первый пароль демо" })
    expect(await inspectDemo()).toEqual({ kind: "no_group", others: 0 })
    const { password, groupId } = await resetDemo()
    await enter(2, password)
    expect(await inspectDemo()).toEqual({ kind: "ready", groupId })
  })

  it("are restored without touching groups of real people", async () => {
    vi.stubEnv("DEMO_PASSWORD", "общий пароль для показа")
    const { password } = await seedDemo()
    expect(password).toBe("общий пароль для показа")
    const sasha = await enter(0, password)
    const real = await trip()
    await joinBy(sasha, await inviteToken(real.sasha, real.a))
    const before = await journalSize(real.sasha, real.a)

    vi.stubEnv("DEMO_PASSWORD", "")
    const { password: next } = await resetDemo()
    expect(next).not.toBe(password)
    expect(await journalSize(real.sasha, real.a)).toEqual(before)
    const again = await enter(0, next)
    expect((await listGroups(again.id)).map((group) => group.name).sort()).toEqual([
      "Группа Саша",
      "Поездка в Минск",
    ])
    const old = await as({ browser: openBrowser() }, () =>
      login({ email: PEOPLE[0]!.email, password })
    )
    expect(old).toMatchObject({ code: "bad_credentials" })
  })
})
