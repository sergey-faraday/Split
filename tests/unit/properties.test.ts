/**
 * Random lives of random groups: expenses of both kinds, corrections, voids, transfers by the
 * plan, partial, excessive and to the wrong person. After every step the core must agree with
 * the independent implementation in `tests/support/oracle.ts`.
 */
import * as fc from "fast-check"
import { describe, expect, it } from "vitest"
import { directDebts, directTotals } from "@/core/explain"
import {
  applyTransfer,
  balancesOf,
  computeState,
  overpayment,
  type LedgerExpense,
  type LedgerTransfer,
} from "@/core/ledger"
import {
  MAX_ACTIVE_EXPENSES,
  MAX_ACTIVE_TRANSFERS,
  MAX_AMOUNT,
  MAX_MEMBERS,
} from "@/core/limits"
import { STEP_KOPECK, STEP_ROUBLE, type AmountStep } from "@/core/money"
import { settle } from "@/core/settle"
import { splitEqual } from "@/core/split"
import { dealEqually, fewestTransfers, FUZZ, netDebts, SEED } from "../support/oracle"

const RUNS = { numRuns: 100 * FUZZ, ...(SEED !== undefined && { seed: SEED }) }
const people = (size: number) => Array.from({ length: size }, (_, i) => i + 1)
const sum = (values: Iterable<number>) => [...values].reduce((a, b) => a + b, 0)

/** An expense of a group, with the amount from one step to the limit. */
function expenseOf(size: number, step: number): fc.Arbitrary<LedgerExpense> {
  const max = MAX_AMOUNT / step
  const units = fc.oneof(
    fc.integer({ min: size, max: 100 }),
    fc.integer({ min: size, max: 1_000_000 }),
    fc.constant(max)
  )
  const category = fc.constantFrom("food", "transport", "fun")
  const payer = fc.integer({ min: 1, max: size })
  const members = fc.uniqueArray(fc.integer({ min: 1, max: size }), { minLength: 1 })
  const equal = fc
    .record({ units, category, payer, members })
    .map(({ units, category, payer, members }) => ({
      category,
      payer,
      amount: units * step,
      shares: [...dealEqually(units * step, members, payer, step)].map(
        ([member, amount]) => ({ member, amount })
      ),
    }))
  const manual = fc
    .record({
      category,
      payer,
      shares: fc.uniqueArray(
        fc.record({
          member: fc.integer({ min: 1, max: size }),
          amount: fc.integer({ min: 1, max: 500_000 }).map((value) => value * step),
        }),
        { minLength: 1, selector: (share) => share.member }
      ),
    })
    .map((fields) => ({ ...fields, amount: sum(fields.shares.map((s) => s.amount)) }))
  return fc.oneof(equal, manual)
}

/** A transfer between any two people, whether there is a debt or not. */
const transferOf = (size: number, step: number): fc.Arbitrary<LedgerTransfer> =>
  fc
    .tuple(
      fc.integer({ min: 1, max: size }),
      fc.integer({ min: 1, max: size - 1 }),
      fc.integer({ min: 1, max: 300_000 })
    )
    .map(([from, shift, units]) => ({
      from,
      to: ((from - 1 + shift) % size) + 1,
      amount: units * step,
    }))

/** A group with its journal. */
const life = (largest: number) =>
  fc
    .tuple(fc.integer({ min: 2, max: largest }), fc.constantFrom(1, 100))
    .chain(([size, step]) =>
      fc.record({
        size: fc.constant(size),
        step: fc.constant(step),
        expenses: fc.array(expenseOf(size, step), { maxLength: 30 }),
        transfers: fc.array(transferOf(size, step), { maxLength: 12 }),
      })
    )

describe("random groups against the independent implementation", () => {
  it("have the same balances, total and categories", async () => {
    await fc.assert(
      fc.property(life(MAX_MEMBERS), ({ size, expenses, transfers }) => {
        const state = computeState(people(size), expenses, transfers)
        expect(balancesOf(state.members)).toEqual(
          netDebts(people(size), expenses, transfers)
        )
        expect(sum(state.members.map((row) => row.balance))).toBe(0)
        expect(state.total).toBe(sum(expenses.map((expense) => expense.amount)))
        const byCategory: Record<string, number> = {}
        for (const { category, amount } of expenses) {
          byCategory[category] = (byCategory[category] ?? 0) + amount
        }
        expect(
          Object.fromEntries(state.categories.map((row) => [row.category, row.amount]))
        ).toEqual(byCategory)
        expect(sum(state.members.map((row) => row.paid))).toBe(state.total)
        expect(sum(state.members.map((row) => row.share))).toBe(state.total)
      }),
      RUNS
    )
  })

  it("have the shortest plan, in which only debtors pay and only creditors receive", async () => {
    await fc.assert(
      fc.property(life(8), ({ size, step, expenses, transfers }) => {
        const state = computeState(people(size), expenses, transfers)
        const balances = netDebts(people(size), expenses, transfers)
        expect(state.plan).toHaveLength(fewestTransfers([...balances.values()]))
        const paid = new Map<number, number>()
        for (const { from, to, amount } of state.plan) {
          expect(amount % step).toBe(0)
          paid.set(from, (paid.get(from) ?? 0) - amount)
          paid.set(to, (paid.get(to) ?? 0) + amount)
        }
        // Everybody sends or receives exactly their balance, so nobody does both.
        for (const [member, balance] of balances) {
          expect(paid.get(member) ?? 0).toBe(balance)
        }
        for (const { from, to } of state.plan) {
          expect(balances.get(from)).toBeLessThan(0)
          expect(balances.get(to)).toBeGreaterThan(0)
        }
      }),
      RUNS
    )
  })

  it("find circles of friends that settle among themselves, up to 20 people", async () => {
    const circle = fc
      .array(fc.integer({ min: -90_000, max: 90_000 }), { minLength: 1, maxLength: 4 })
      .map((values) => [...values, -sum(values)])
    await fc.assert(
      fc.property(fc.array(circle, { minLength: 1, maxLength: 4 }), (circles) => {
        const balances = new Map(circles.flat().map((value, i) => [i + 1, value]))
        const enough = sum(
          circles.map((c) => Math.max(c.filter((value) => value !== 0).length - 1, 0))
        )
        const plan = settle(balances)
        expect(plan.length).toBeLessThanOrEqual(enough)
        const after = plan.reduce(applyTransfer, balances)
        expect([...after.values()].filter((balance) => balance !== 0)).toEqual([])
      }),
      RUNS
    )
  })
})

describe("order and rounding", () => {
  it("do not matter: any order of records gives the same state", async () => {
    const shuffled = <T>(list: T[]) =>
      fc.shuffledSubarray(list, { minLength: list.length })
    const groups = life(MAX_MEMBERS).chain((group) =>
      fc.tuple(
        fc.constant(group),
        shuffled(people(group.size)),
        shuffled(group.expenses),
        shuffled(group.transfers)
      )
    )
    await fc.assert(
      fc.property(groups, ([group, members, expenses, transfers]) => {
        expect(computeState(members, expenses, transfers)).toEqual(
          computeState(people(group.size), group.expenses, group.transfers)
        )
      }),
      RUNS
    )
  })

  it("lose nothing: equal shares of any amount add up and differ by one step", async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: 1, max: MAX_MEMBERS }),
        fc.nat({ max: MAX_AMOUNT / 100 - MAX_MEMBERS }),
        fc.constantFrom<AmountStep>(STEP_KOPECK, STEP_ROUBLE),
        fc.integer({ min: 1, max: MAX_MEMBERS + 1 }),
        (size, extra, step, payer) => {
          const amount = (size + extra) * step
          const shares = splitEqual(amount, people(size), payer, step)
          expect(shares).toEqual(
            new Map(
              [...dealEqually(amount, people(size), payer, step)].sort(
                ([a], [b]) => a - b
              )
            )
          )
          const amounts = [...shares.values()]
          expect(sum(amounts)).toBe(amount)
          expect(Math.max(...amounts) - Math.min(...amounts)).toBeLessThanOrEqual(step)
        }
      ),
      RUNS
    )
  })
})

describe("paying in real life", () => {
  it("keeps the other rows of the plan when one of them is paid, in any order", async () => {
    await fc.assert(
      fc.property(life(10), fc.nat(), (group, start) => {
        const { size, expenses, transfers } = group
        let { plan } = computeState(people(size), expenses, transfers)
        const done = [...transfers]
        let turn = start
        while (plan.length > 0) {
          const row = plan[turn++ % plan.length]!
          done.push(row)
          const after = computeState(people(size), expenses, done)
          expect(after.plan).toEqual(plan.filter((other) => other !== row))
          plan = after.plan
        }
        expect(
          [...netDebts(people(size), expenses, done).values()].every((b) => b === 0)
        ).toBe(true)
      }),
      RUNS
    )
  })

  it("turns an excess into a debt of the receiver and a shortage into a smaller debt", async () => {
    await fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1_000_000 }),
        fc.integer({ min: 1, max: 2_000_000 }),
        (debt, paid) => {
          const expense: LedgerExpense = {
            category: "food",
            amount: debt,
            payer: 1,
            shares: [{ member: 2, amount: debt }],
          }
          const transfer = { from: 2, to: 1, amount: paid }
          const before = balancesOf(computeState([1, 2], [expense], []).members)
          const { plan } = computeState([1, 2], [expense], [transfer])
          const left = debt - paid
          expect(plan).toEqual(
            left === 0
              ? []
              : [
                  left > 0
                    ? { from: 2, to: 1, amount: left }
                    : { from: 1, to: 2, amount: -left },
                ]
          )
          expect(overpayment(before, transfer)).toBe(Math.max(-left, 0))
          expect(applyTransfer(before, transfer).get(2)).toBe(paid - debt)
        }
      ),
      RUNS
    )
  })

  it("explains the same balance by separate debts", async () => {
    await fc.assert(
      fc.property(life(MAX_MEMBERS), ({ size, expenses }) => {
        const debts = directDebts(expenses)
        const totals = directTotals(people(size), debts)
        expect(
          new Map(totals.map((row) => [row.member, row.receives - row.gives]))
        ).toEqual(netDebts(people(size), expenses, []))
        // Every expense explains its own amount: the debts to its payer and the payer's share.
        for (const expense of expenses) {
          const own = debts.filter((debt) => debt.expense === expense)
          expect(own.every((debt) => debt.to === expense.payer)).toBe(true)
          expect(
            [
              ...own.map((debt) => [debt.from, debt.amount]),
              ...expense.shares
                .filter((share) => share.member === expense.payer)
                .map((share) => [share.member, share.amount]),
            ].sort(([a], [b]) => a! - b!)
          ).toEqual(
            expense.shares
              .map((share) => [share.member, share.amount])
              .sort(([a], [b]) => a! - b!)
          )
        }
      }),
      RUNS
    )
  })
})

describe("the largest group allowed", () => {
  it("is exact to a kopeck with 2 000 expenses and 1 000 transfers at the limit", () => {
    const members = people(MAX_MEMBERS)
    const expenses = Array.from({ length: MAX_ACTIVE_EXPENSES }, (_, i) => {
      const payer = (i % 3) + 1
      const shared = members.slice(i % 7)
      const shares = dealEqually(MAX_AMOUNT, shared, payer, 1)
      return {
        category: "fun",
        amount: MAX_AMOUNT,
        payer,
        shares: [...shares].map(([member, amount]) => ({ member, amount })),
      }
    })
    const transfers = Array.from({ length: MAX_ACTIVE_TRANSFERS }, (_, i) => ({
      from: (i % 19) + 2,
      to: 1,
      amount: MAX_AMOUNT,
    }))
    const state = computeState(members, expenses, transfers)
    const balances = netDebts(members, expenses, transfers)
    expect(balancesOf(state.members)).toEqual(balances)
    expect(state.total).toBe(MAX_ACTIVE_EXPENSES * MAX_AMOUNT)
    const after = state.plan.reduce(applyTransfer, balances)
    expect([...after.values()].every((balance) => balance === 0)).toBe(true)
  })
})
