/**
 * Money rules on a real database: the example of the assignment, repeated requests, parallel
 * requests, limits.
 */
import { randomUUID } from "node:crypto"
import { sql } from "drizzle-orm"
import { beforeEach, describe, expect, it } from "vitest"
import { CATEGORY_IDS } from "@/contract/categories"
import type { MarkTransferInput } from "@/contract/schemas"
import { MAX_ACTIVE_EXPENSES, MAX_ACTIVE_TRANSFERS } from "@/core/limits"
import {
  addExpense,
  markTransfer,
  reviseExpense,
  voidExpense,
  voidTransfer,
} from "@/server/actions/ledger"
import { mutateGroup } from "@/server/dal/access"
import { listGroups } from "@/server/dal/groups"
import { loadForWrite } from "@/server/dal/journal"
import { db } from "@/server/db/client"
import { as, type Outcome } from "./support/browser"
import {
  balances,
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

let t: Awaited<ReturnType<typeof trip>>
beforeEach(async () => {
  t = await trip()
})

const transfer = (fields: Partial<MarkTransferInput> = {}): MarkTransferInput => ({
  groupId: t.a,
  key: randomUUID(),
  kind: "plan",
  from: 3,
  to: 2,
  amount: "2000",
  ...fields,
})

/** Unwraps a successful outcome. */
function ok<T>(outcome: Outcome<T>): T {
  if (outcome.kind !== "ok") throw new Error(JSON.stringify(outcome))
  return outcome.data
}

/** A group of two people that counts kopecks. */
async function pair(): Promise<{ group: string; one: Person; two: Person }> {
  const [one, two] = [await newPerson("Аня"), await newPerson("Боря")]
  const group = await newGroup(one, true)
  await joinBy(two, await inviteToken(one, group))
  return { group, one, two }
}

describe("trip to Minsk", () => {
  it("gives the numbers of the assignment", async () => {
    const { state } = await view(t.sasha, t.a)
    expect(state.total).toBe(1_350_000)
    expect(state.categories).toEqual([
      { category: "transport", amount: 750_000 },
      { category: "food", amount: 600_000 },
    ])
    expect(await balances(t.sasha, t.a)).toEqual([0, 2000, -2000])
    expect(state.plan).toEqual([{ from: 3, to: 2, amount: 200_000 }])
  })

  it("settles after the transfer and keeps the history and the total", async () => {
    ok(await as(t.dima, () => markTransfer(transfer())))
    const group = await view(t.sasha, t.a)
    expect(await balances(t.sasha, t.a)).toEqual([0, 0, 0])
    expect(group.state.plan).toEqual([])
    expect(group.state.total).toBe(1_350_000)
    expect([group.expenses.length, group.transfers.length]).toEqual([3, 1])
  })

  it("keeps the category of every expense, also of a corrected one", async () => {
    const { group, one } = await pair()
    const input = (category: (typeof CATEGORY_IDS)[number], roubles: number) =>
      expenseInput(group, {
        category,
        amount: String(roubles),
        split: { mode: "equal", members: [1, 2] },
      })
    const ids: string[] = []
    for (const [i, category] of CATEGORY_IDS.entries()) {
      const added = await as(one, () => addExpense(input(category, i + 1)))
      ids.push(ok(added).id)
    }
    const all = await view(one, group)
    expect(ids.map((id) => all.expenses.find((e) => e.id === id)!.category)).toEqual(
      CATEGORY_IDS
    )
    const largestFirst = CATEGORY_IDS.map((category, i) => ({
      category,
      amount: (i + 1) * 100,
    })).reverse()
    expect(all.state.categories).toEqual(largestFirst)

    const [first, second] = CATEGORY_IDS
    ok(
      await as(one, () =>
        reviseExpense({ ...input(second!, 1), groupId: group, expenseId: ids[0]! })
      )
    )
    const { categories } = (await view(one, group)).state
    expect(categories.find((row) => row.category === first)).toBeUndefined()
    expect(categories.find((row) => row.category === second)!.amount).toBe(300)
  })

  it("shows the same balance in the list of groups as inside the group", async () => {
    ok(await as(t.dima, () => markTransfer(transfer({ kind: "actual", amount: "700" }))))
    ok(await as(t.sasha, () => voidExpense({ groupId: t.a, expenseId: t.taxi })))
    const inside = await balances(t.sasha, t.a)
    const people = [t.sasha, t.petya, t.dima]
    const lists = await Promise.all(people.map((person) => listGroups(person.id)))
    expect(lists.map((list) => list[0]!.balance / 100)).toEqual(inside)
  })
})

describe("corrections", () => {
  it("replaces an expense and keeps both versions", async () => {
    const { id } = ok(
      await as(t.sasha, () =>
        reviseExpense({ ...expenseInput(t.a, { amount: "9000" }), expenseId: t.dinner })
      )
    )
    const { expenses, state } = await view(t.sasha, t.a)
    const [next, previous] = [id, t.dinner].map((x) => expenses.find((e) => e.id === x)!)
    expect(next).toMatchObject({ amount: 900_000, replacesId: t.dinner, voided: null })
    expect(previous).toMatchObject({ amount: 600_000, replacedById: id })
    expect(previous!.voided).toMatchObject({ author: 1 })
    expect(state.total).toBe(1_650_000)
  })

  it("refuses to change a record that is already voided", async () => {
    // Петя paid for the tickets and voids them, Саша created the group and is late.
    const target = { groupId: t.a, expenseId: t.tickets }
    ok(await as(t.petya, () => voidExpense(target)))
    const before = await journalSize(t.sasha, t.a)
    const again = await as(t.sasha, () => voidExpense(target))
    const revised = await as(t.sasha, () =>
      reviseExpense({ ...expenseInput(t.a), ...target })
    )
    expect([again, revised]).toMatchObject([
      { code: "already_voided" },
      { code: "already_voided" },
    ])
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("returns the debt when a transfer is voided, once", async () => {
    const { id } = ok(await as(t.dima, () => markTransfer(transfer())))
    const input = { groupId: t.a, transferId: id }
    ok(await as(t.petya, () => voidTransfer(input)))
    expect(await as(t.dima, () => voidTransfer(input))).toMatchObject({
      code: "already_voided",
    })
    expect(await balances(t.sasha, t.a)).toEqual([0, 2000, -2000])
  })
})

describe("reading before a write", () => {
  it("takes the active records and, of the archive, only the named ones", async () => {
    const marked = ok(await as(t.dima, () => markTransfer(transfer()))).id
    ok(await as(t.dima, () => voidTransfer({ groupId: t.a, transferId: marked })))
    ok(await as(t.dima, () => voidExpense({ groupId: t.a, expenseId: t.taxi })))
    const load = async (ids: (string | null)[]) => {
      const group = await mutateGroup(t.sasha.id, t.a, (ctx) => loadForWrite(ctx, ids))
      return [...group.expenses, ...group.transfers].map((record) => record.id).sort()
    }
    const active = [t.dinner, t.tickets]
    expect(await load([])).toEqual([...active].sort())
    expect(await load([null, t.taxi])).toEqual([...active, t.taxi].sort())
    expect(await load([marked])).toEqual([...active, marked].sort())
  })
})

describe("plan and actual transfers", () => {
  it("answers a stale recommendation with the current plan and saves nothing", async () => {
    ok(
      await as(t.petya, () => markTransfer(transfer({ kind: "actual", amount: "1500" })))
    )
    const before = await journalSize(t.sasha, t.a)
    expect(await as(t.dima, () => markTransfer(transfer()))).toMatchObject({
      code: "plan_changed",
      plan: [{ from: 3, to: 2, amount: 50_000 }],
    })
    expect(await journalSize(t.sasha, t.a)).toEqual(before)
  })

  it("records an overpayment as a fact and turns the debt around", async () => {
    ok(await as(t.dima, () => markTransfer(transfer({ kind: "actual", amount: "2500" }))))
    expect((await view(t.sasha, t.a)).state.plan).toEqual([
      { from: 2, to: 3, amount: 50_000 },
    ])
  })

  it("caps a free transfer at 10 000 000 ₽ but not a recommended one", async () => {
    const { group, one, two } = await pair()
    const big = expenseInput(group, {
      amount: "6000000",
      split: { mode: "equal", members: [2] },
    })
    ok(await as(one, () => addExpense(big)))
    ok(await as(one, () => addExpense({ ...big, key: randomUUID() })))
    const send = (kind: "plan" | "actual", amount: string) =>
      as(two, () =>
        markTransfer({ groupId: group, key: randomUUID(), kind, from: 2, to: 1, amount })
      )
    expect(await send("actual", "10000000,01")).toMatchObject({ code: "too_large" })
    expect((await send("plan", "12000000")).kind).toBe("ok")
    expect(await balances(one, group)).toEqual([0, 0])
  })
})

describe("invalid amounts", () => {
  it.each([
    ["0", "non_positive"],
    ["-5", "negative"],
    ["10,50", "kopecks_not_allowed"],
    ["1e3", "format"],
    ["10000001", "too_large"],
  ])("refuses %s with %s in a group without kopecks", async (amount, code) => {
    const outcome = await as(t.petya, () => addExpense(expenseInput(t.a, { amount })))
    expect(outcome).toMatchObject({
      kind: "refused",
      code,
      fields: { amount: expect.any(String) },
    })
  })

  it("refuses shares that do not add up and shares below one kopeck", async () => {
    const { group, one } = await pair()
    const manual = expenseInput(group, {
      amount: "100",
      split: {
        mode: "manual",
        shares: [
          { member: 1, amount: "50,01" },
          { member: 2, amount: "50" },
        ],
      },
    })
    expect(await as(one, () => addExpense(manual))).toMatchObject({
      code: "shares_mismatch",
    })
    const tiny = expenseInput(group, {
      amount: "0,01",
      split: { mode: "equal", members: [1, 2] },
    })
    expect(await as(one, () => addExpense(tiny))).toMatchObject({ code: "too_small" })
    expect((await view(one, group)).expenses).toEqual([])
  })
})

describe("repeated and parallel requests", () => {
  it("saves one expense for ten identical requests", async () => {
    const input = expenseInput(t.a, { title: "Кофе" })
    const outcomes = await Promise.all(
      Array.from({ length: 10 }, () => as(t.petya, () => addExpense(input)))
    )
    expect(new Set(outcomes.map((outcome) => ok(outcome).id)).size).toBe(1)
    const { expenses } = await view(t.sasha, t.a)
    expect(expenses.filter((expense) => expense.title === "Кофе")).toHaveLength(1)
  })

  it("records one transfer when both sides mark the same row at once", async () => {
    const outcomes = await Promise.all([
      as(t.dima, () => markTransfer(transfer())),
      as(t.petya, () => markTransfer(transfer())),
    ])
    const refused = outcomes.filter((outcome) => outcome.kind === "refused")
    expect(refused).toMatchObject([{ code: "possible_duplicate" }])
    expect(await balances(t.sasha, t.a)).toEqual([0, 0, 0])
  })

  it("keeps one version when two people correct one expense at once", async () => {
    const revise = (amount: string) => () =>
      reviseExpense({ ...expenseInput(t.a, { amount, payer: 2 }), expenseId: t.tickets })
    const outcomes = await Promise.all([
      as(t.petya, revise("7000")),
      as(t.sasha, revise("8000")),
    ])
    const winner = outcomes.findIndex((outcome) => outcome.kind === "ok")
    expect(outcomes[1 - winner]).toMatchObject({
      kind: "refused",
      code: "already_voided",
    })
    const { expenses } = await view(t.sasha, t.a)
    const active = expenses.filter((e) => !e.voided && e.title !== "Такси")
    expect(active.filter((e) => e.id !== t.dinner)).toMatchObject([
      {
        id: ok(outcomes[winner]!).id,
        replacesId: t.tickets,
        amount: [700_000, 800_000][winner],
        author: [2, 1][winner],
      },
    ])
  })
})

describe("limits", () => {
  it("accepts the last expense of the quota, then only corrections until a void", async () => {
    const { group, one } = await pair()
    await db().execute(sql`
      with fresh as (
        insert into expenses (group_id, title, category, amount, payer_no, split_mode, author_no, key)
        select ${group}, 'Массовый', 'other', 100, 1, 'equal', 1, gen_random_uuid()
        from generate_series(1, ${MAX_ACTIVE_EXPENSES - 1}) returning id
      )
      insert into expense_shares (expense_id, group_id, member_no, amount)
      select id, ${group}, 1, 100 from fresh`)
    const input = () => expenseInput(group, { split: { mode: "equal", members: [1] } })
    const last = ok(await as(one, () => addExpense(input()))).id
    const refused = { kind: "refused", code: "expenses_quota" }
    expect(await as(one, () => addExpense(input()))).toMatchObject(refused)

    const revise = () => reviseExpense({ ...input(), expenseId: last })
    const revised = ok(await as(one, revise)).id
    expect(await as(one, () => addExpense(input()))).toMatchObject(refused)
    ok(await as(one, () => voidExpense({ groupId: group, expenseId: revised })))
    ok(await as(one, () => addExpense(input())))
  })

  it("accepts the last transfer of the quota, then none until a void", async () => {
    const { group, one } = await pair()
    await db().execute(sql`
      insert into transfers (group_id, from_no, to_no, amount, author_no, key)
      select ${group}, 1, 2, 100, 1, gen_random_uuid()
      from generate_series(1, ${MAX_ACTIVE_TRANSFERS - 1})`)
    const send = (amount: string) =>
      as(one, () =>
        markTransfer(transfer({ groupId: group, kind: "actual", from: 1, to: 2, amount }))
      )
    const last = ok(await send("2")).id
    expect(await send("3")).toMatchObject({ kind: "refused", code: "transfers_quota" })
    ok(await as(one, () => voidTransfer({ groupId: group, transferId: last })))
    ok(await send("3"))
  })
})
