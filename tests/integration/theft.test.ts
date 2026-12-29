/**
 * A dishonest member with a browser: forged forms, old keys, ten tabs, a friend in the group.
 * "attempts" must leave the thief without a gain. "trust" holds what the product allows on
 * purpose: the gain is there, and so is the record that names its author.
 *
 * Дима (3) is the thief and owes Петя (2) 2 000 ₽. Саша (1) has created the group.
 */
import { randomUUID } from "node:crypto"
import { beforeEach, describe, expect, it } from "vitest"
import type { AddExpenseInput, MarkTransferInput } from "@/contract/schemas"
import type { GroupView } from "@/contract/views"
import { memberLabels } from "@/lib/member-names"
import * as ledger from "@/server/actions/ledger"
import { as, type Outcome } from "./support/browser"
import {
  expenseInput,
  inviteToken,
  joinBy,
  newGroup,
  newPerson,
  trip,
  view,
  type Person,
} from "./support/people"

const THIEF = 3
let t: Awaited<ReturnType<typeof trip>>
let before: GroupView
beforeEach(async () => {
  t = await trip()
  before = await view(t.sasha, t.a)
})

/** Equal split between the members. */
const equal = (...members: number[]) => ({ mode: "equal" as const, members })
const add = (who: Person, fields: Partial<AddExpenseInput> = {}) =>
  as(who, () => ledger.addExpense(expenseInput(t.a, fields)))
const revise = (who: Person, expenseId: string, fields: Partial<AddExpenseInput> = {}) =>
  as(who, () => ledger.reviseExpense({ ...expenseInput(t.a, fields), expenseId }))
const cancel = (who: Person, expenseId: string) =>
  as(who, () => ledger.voidExpense({ groupId: t.a, expenseId }))
const cancelMark = (who: Person, transferId: string) =>
  as(who, () => ledger.voidTransfer({ groupId: t.a, transferId }))
const mark = (who: Person, fields: Partial<MarkTransferInput> = {}) =>
  as(who, () =>
    ledger.markTransfer({
      groupId: t.a,
      key: randomUUID(),
      kind: "actual",
      from: 3,
      to: 2,
      amount: "2000",
      ...fields,
    })
  )

/** Id of a record that must have been saved. */
function idOf(outcome: Outcome<{ id: string }>): string {
  if (outcome.kind !== "ok") throw new Error(JSON.stringify(outcome))
  return outcome.data.id
}

const idsOf = ({ expenses, transfers }: GroupView) =>
  [...expenses, ...transfers].map((record) => record.id)
const balanceOf = (group: GroupView, no: number) =>
  group.state.members.find((row) => row.member === no)?.balance ?? 0

/** The ledger adds up, no record has left the history. Returns the gain of a member. */
async function audit(no = THIEF, since = before): Promise<number> {
  const now = await view(t.sasha, since.id)
  const active = now.expenses.filter((expense) => !expense.voided)
  expect(now.state.members.reduce((sum, row) => sum + row.balance, 0)).toBe(0)
  expect(now.state.total).toBe(active.reduce((sum, expense) => sum + expense.amount, 0))
  expect(idsOf(now)).toEqual(expect.arrayContaining(idsOf(since)))
  return balanceOf(now, no) - balanceOf(since, no)
}

describe("theft by a look-alike name", () => {
  /** What the eye sees: ignorable characters have no glyph, Latin "C" is drawn as Cyrillic "С". */
  const seen = (text: string) =>
    text.replace(/\p{Default_Ignorable_Code_Point}/gu, "").replace(/C/g, "С")

  it.each([
    ["an invisible variation selector", "Саша\u{e0100}"],
    ["a Latin letter", "Cаша"],
  ])("tells the twin of a member apart from the original: %s", async (_, name) => {
    const twin = await newPerson(name)
    await joinBy(twin, t.token)
    // Петя records the dinner of Саша and picks one of two equal names in the list of payers.
    idOf(await add(t.petya, { payer: 4, split: equal(2, 3) }))
    expect(await audit(4)).toBe(600_000)
    const labels = memberLabels((await view(t.petya, t.a)).members)
    expect(seen(labels.get(4)!)).not.toBe(seen(labels.get(1)!))
  })
})

describe("attempts", () => {
  it("numbers of members that are not join numbers", async () => {
    for (const no of [2.5, 0, -2, 21, "2", null, NaN, [2]] as number[]) {
      const payer = await add(t.dima, { payer: no })
      const share = await add(t.dima, { split: equal(no, 1) })
      const outcomes = [payer, share, await mark(t.dima, { to: no })]
      expect(outcomes, String(no)).toMatchObject(Array(3).fill({ code: "validation" }))
    }
    expect(await view(t.sasha, t.a)).toEqual(before)
  })

  it("negative, repeated and unreadable amounts", async () => {
    const manual = (...typed: [number, string][]) => ({
      payer: THIEF,
      split: {
        mode: "manual" as const,
        shares: typed.map(([member, amount]) => ({ member, amount })),
      },
    })
    const forged: [Partial<AddExpenseInput>, string][] = [
      [manual([3, "-3000"], [2, "9000"]), "negative"],
      [manual([2, "3000"], [2, "3000"]), "duplicate_participant"],
      [manual([2, "6000"], [3, "0,01"]), "kopecks_not_allowed"],
      [manual([2, "6000"], [3, "1"]), "shares_mismatch"],
      [{ split: equal(2, 2, 3) }, "duplicate_participant"],
    ]
    for (const [fields, code] of forged) {
      expect(await add(t.dima, fields), code).toMatchObject({ kind: "refused", code })
    }
    const amounts = ["-2000", "−2000", "٢٠٠٠", "0x7d0", "2000,001", "9".repeat(20), "2e3"]
    for (const amount of amounts) {
      expect((await mark(t.dima, { amount })).kind, amount).toBe("refused")
    }
    expect(await view(t.sasha, t.a)).toEqual(before)
  })

  it("another order of participants to pass the odd kopeck on", async () => {
    const group = await newGroup(t.sasha, true)
    const token = await inviteToken(t.sasha, group)
    for (const person of [t.petya, t.dima]) await joinBy(person, token)
    const empty = await view(t.sasha, group)
    for (const split of [equal(1, 2, 3), equal(3, 2, 1), equal(2, 1, 3)]) {
      idOf(await add(t.dima, { groupId: group, payer: THIEF, amount: "0,05", split }))
    }
    // 5 kopecks paid by the thief: 2 are his own share every time, 3 come back.
    expect(await audit(THIEF, empty)).toBe(9)
  })

  it("old keys sent again after the records were cancelled", async () => {
    const keys = [randomUUID(), randomUUID(), randomUUID()] as const
    const dinner = idOf(await add(t.dima, { key: keys[0], payer: THIEF }))
    const payment = idOf(await mark(t.dima, { key: keys[1] }))
    const correct = () =>
      revise(t.dima, dinner, { key: keys[2], payer: THIEF, title: "Б" })
    const corrected = idOf(await correct())
    await cancel(t.sasha, corrected)
    await cancelMark(t.petya, payment)
    const cancelled = await view(t.sasha, t.a)
    expect(idOf(await mark(t.dima, { key: keys[1] }))).toBe(payment)
    expect(idOf(await correct())).toBe(corrected)
    expect(await view(t.sasha, t.a)).toEqual(cancelled)
    expect(await audit()).toBe(0)
  })

  it("rights named in the form or kept from an old version", async () => {
    const forged = { payer: THIEF, author: THIEF, isCreator: true }
    expect((await revise(t.dima, t.dinner, forged)).kind).toBe("not_found")
    expect(await view(t.sasha, t.a)).toEqual(before)
    // The thief is the payer and the author of the taxi. Саша finds out that Петя paid.
    idOf(await revise(t.sasha, t.taxi, { payer: 2, split: equal(2, 3), amount: "1500" }))
    const fixed = await view(t.sasha, t.a)
    const late = [
      await revise(t.dima, t.taxi, { payer: 3 }),
      await cancel(t.dima, t.taxi),
    ]
    expect(late).toMatchObject([{ code: "already_voided" }, { code: "already_voided" }])
    expect(await audit(THIEF, fixed)).toBe(0)
  })

  it("a false lastSeen that hides the mark of the other side", async () => {
    const old = idOf(await mark(t.dima, { amount: "1" }))
    await cancelMark(t.dima, old)
    const first = idOf(await mark(t.petya, { amount: "500" }))
    const received = await view(t.sasha, t.a)
    for (const lastSeen of [old, old.toUpperCase(), first.toUpperCase(), t.dinner]) {
      expect(await mark(t.dima, { amount: "500", lastSeen })).toMatchObject({
        code: "possible_duplicate",
        duplicate: { id: first },
      })
    }
    expect(await audit(THIEF, received)).toBe(0)
  })

  it("one plan row from ten tabs, some with the group id in capitals", async () => {
    const tabs = Array.from({ length: 10 }, (_, i) =>
      mark(i % 2 ? t.dima : t.petya, {
        kind: "plan",
        groupId: i % 3 ? t.a : t.a.toUpperCase(),
      })
    )
    const kinds = (await Promise.all(tabs)).map((outcome) => outcome.kind)
    expect(kinds.filter((kind) => kind === "ok")).toHaveLength(1)
    // The confirmed second mark is not a plan row any more.
    const lastSeen = (await view(t.sasha, t.a)).transfers[0]!.id
    const again = await mark(t.dima, { kind: "plan", lastSeen })
    expect(again).toMatchObject({ code: "plan_changed", plan: [] })
    expect(await audit()).toBe(200_000)
  })

  it("a correction, a void and a repayment of one debt at the same moment", async () => {
    const raised = { payer: THIEF, amount: "9000", split: equal(2) }
    const [corrected, voided] = await Promise.all([
      revise(t.dima, t.taxi, raised),
      cancel(t.sasha, t.taxi),
      mark(t.petya, { kind: "plan" }),
    ])
    expect([corrected.kind, voided.kind].sort()).toEqual(["ok", "refused"])
    const { expenses, transfers } = await view(t.sasha, t.a)
    const won = corrected.kind === "ok"
    expect(expenses.filter((e) => !e.voided)).toHaveLength(won ? 3 : 2)
    const paid = transfers.length * 200_000
    // The taxi was worth 1 000 ₽ to the thief, the raised one is worth 9 000 ₽.
    expect(await audit()).toBe(paid + (won ? 800_000 : -100_000))
  })
})

describe("trust: a gain that the history shows", () => {
  it("a debt moved to a friend who will never pay", async () => {
    const friend = await newPerson("Олег")
    await joinBy(friend, t.token)
    idOf(await mark(t.dima, { to: 4 }))
    const { state, transfers } = await view(t.petya, t.a)
    expect(state.plan).toEqual([{ from: 4, to: 2, amount: 200_000 }])
    expect(transfers).toMatchObject([{ author: THIEF, from: THIEF, to: 4, voided: null }])
    // Петя is still owed the money but is not a side of the mark and may not cancel it.
    expect(await cancelMark(t.petya, transfers[0]!.id)).toEqual({ kind: "not_found" })
    expect(await audit()).toBe(200_000)
  })

  it("a payer rewritten by the author, whom the real payer cannot stop", async () => {
    const id = idOf(await add(t.dima, { payer: 2, split: equal(1) }))
    const start = await view(t.sasha, t.a)
    const next = idOf(await revise(t.dima, id, { payer: THIEF, split: equal(1) }))
    expect(await cancel(t.petya, next)).toEqual({ kind: "not_found" })
    const old = (await view(t.petya, t.a)).expenses.find((e) => e.id === id)
    expect(old).toMatchObject({ payer: 2, replacedById: next })
    expect(await audit(THIEF, start)).toBe(600_000)
  })
})
