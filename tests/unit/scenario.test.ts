/**
 * The example from the assignment and the boundary cases, readable without the golden file.
 */
import { describe, expect, it } from "vitest"
import { directDebts, directTotals } from "@/core/explain"
import {
  assertBalanceLimit,
  computeState,
  type LedgerExpense,
  type LedgerTransfer,
} from "@/core/ledger"
import { BALANCE_LIMIT } from "@/core/limits"
import { STEP_KOPECK, STEP_ROUBLE } from "@/core/money"
import { settle } from "@/core/settle"
import { splitEqual } from "@/core/split"
import { codeOf } from "./support/journal"

const [SASHA, PETYA, DIMA] = [1, 2, 3] as const
const MEMBERS = [SASHA, PETYA, DIMA]
/** Roubles to kopecks. */
const rub = (value: number) => value * 100

const share = (member: number, amount: number) => ({ member, amount: rub(amount) })
const dinner: LedgerExpense = {
  category: "food",
  amount: rub(6_000),
  payer: SASHA,
  shares: [share(SASHA, 3_000), share(DIMA, 3_000)],
}
const tickets: LedgerExpense = {
  category: "transport",
  amount: rub(6_000),
  payer: PETYA,
  shares: [share(PETYA, 3_000), share(SASHA, 3_000)],
}
const taxi: LedgerExpense = {
  category: "transport",
  amount: rub(1_500),
  payer: DIMA,
  shares: [share(DIMA, 500), share(PETYA, 1_000)],
}
const expenses = [dinner, tickets, taxi]

const balances = (transfers: LedgerTransfer[] = []) =>
  computeState(MEMBERS, expenses, transfers).members.map((row) => row.balance)

describe("trip to Minsk from the assignment", () => {
  const state = computeState(MEMBERS, expenses, [])

  it("adds up the total and the categories", () => {
    expect(state.total).toBe(rub(13_500))
    expect(state.categories).toEqual([
      { category: "transport", amount: rub(7_500) },
      { category: "food", amount: rub(6_000) },
    ])
  })

  it("gives balances 0, +2 000 and −2 000", () => {
    expect(balances()).toEqual([0, rub(2_000), rub(-2_000)])
  })

  it("replaces three debts for 7 000 ₽ with one transfer for 2 000 ₽", () => {
    expect(directDebts(expenses)).toEqual([
      { from: DIMA, to: SASHA, amount: rub(3_000), expense: dinner },
      { from: SASHA, to: PETYA, amount: rub(3_000), expense: tickets },
      { from: PETYA, to: DIMA, amount: rub(1_000), expense: taxi },
    ])
    expect(state.plan).toEqual([{ from: DIMA, to: PETYA, amount: rub(2_000) }])
  })

  it("leads everybody to the same result as paying every debt separately", () => {
    const direct = directTotals(MEMBERS, directDebts(expenses))
    expect(direct).toEqual([
      { member: SASHA, receives: rub(3_000), gives: rub(3_000) },
      { member: PETYA, receives: rub(3_000), gives: rub(1_000) },
      { member: DIMA, receives: rub(1_000), gives: rub(3_000) },
    ])
    expect(direct.map((row) => row.receives - row.gives)).toEqual(balances())
  })

  it("explains also those who owe nothing and are owed nothing", () => {
    expect(directTotals([...MEMBERS, 4], directDebts([dinner]))).toEqual([
      { member: SASHA, receives: rub(3_000), gives: 0 },
      { member: PETYA, receives: 0, gives: 0 },
      { member: DIMA, receives: 0, gives: rub(3_000) },
      { member: 4, receives: 0, gives: 0 },
    ])
  })

  it("settles the group with the recommended transfer and changes no expenses", () => {
    const after = computeState(MEMBERS, expenses, state.plan)
    expect(after.members.map((row) => row.balance)).toEqual([0, 0, 0])
    expect(after.plan).toEqual([])
    expect(after.total).toBe(rub(13_500))
  })
})

describe("equal split that does not divide evenly", () => {
  /**
   * Why this boundary: naive rounding gives 33 + 33 + 33 = 99 and one rouble disappears, so
   * balances stop adding up to zero and the group can never be settled.
   */
  it("gives the leftover rouble to the payer: 100 ₽ for three is 34 + 33 + 33", () => {
    const shares = splitEqual(rub(100), MEMBERS, PETYA, STEP_ROUBLE)
    expect([...shares.values()].reduce((sum, value) => sum + value, 0)).toBe(rub(100))
    expect(shares.get(PETYA)).toBe(rub(34))
    expect(shares.get(SASHA)).toBe(rub(33))
    expect(shares.get(DIMA)).toBe(rub(33))
  })

  it("works to a kopeck in a group that counts them: 33,34 + 33,33 + 33,33", () => {
    const shares = splitEqual(rub(100), MEMBERS, PETYA, STEP_KOPECK)
    expect(shares.get(PETYA)).toBe(3_334)
    expect(shares.get(SASHA)).toBe(3_333)
    expect(shares.get(DIMA)).toBe(3_333)
  })

  it("spreads several leftover units one by one: 0,39 ₽ for twenty", () => {
    const twenty = Array.from({ length: 20 }, (_, i) => i + 1)
    const shares = [...splitEqual(39, twenty, 1, STEP_KOPECK).values()]
    expect(shares.reduce((sum, value) => sum + value, 0)).toBe(39)
    expect(Math.max(...shares) - Math.min(...shares)).toBe(1)
  })

  it("refuses an amount that leaves somebody without a share", () => {
    expect(codeOf(() => splitEqual(19, [...Array(20).keys()], 1, STEP_KOPECK))).toBe(
      "too_small"
    )
  })
})

describe("settlement", () => {
  /**
   * Why this boundary: sending the largest debt to the largest creditor (4 to the one who is owed
   * 5) needs four transfers here. Two of the five people settle between themselves, so three are
   * enough.
   */
  it("finds people who can settle among themselves", () => {
    const plan = settle(
      new Map([
        [1, 5],
        [2, 4],
        [3, -4],
        [4, -3],
        [5, -2],
      ])
    )
    expect(plan).toHaveLength(3)
    expect(plan).toContainEqual({ from: 3, to: 2, amount: 4 })
  })

  it("returns nothing for a settled group", () => {
    expect(settle(new Map(MEMBERS.map((member) => [member, 0])))).toEqual([])
  })

  it("accepts a balance at the limit and refuses the next kopeck", () => {
    const row = (balance: number) => [
      { member: 1, paid: 0, share: 0, sent: 0, received: 0, balance },
    ]
    expect(codeOf(() => assertBalanceLimit(row(BALANCE_LIMIT)))).toBeNull()
    expect(codeOf(() => assertBalanceLimit(row(-BALANCE_LIMIT - 1)))).toBe(
      "balance_limit"
    )
  })
})
