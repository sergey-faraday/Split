/** Small cases, all of them: no luck and no chosen examples. */
import { describe, expect, it } from "vitest"
import { applyTransfer, computeState, overpayment } from "@/core/ledger"
import { STEP_KOPECK, STEP_ROUBLE } from "@/core/money"
import { settle } from "@/core/settle"
import { splitEqual } from "@/core/split"
import { dealEqually, fewestTransfers, netDebts } from "../support/oracle"

/** Every list of `size` whole numbers from −limit to limit that adds up to zero. */
function* zeroSums(size: number, limit: number, sum = 0): Generator<number[]> {
  if (size === 1) {
    if (Math.abs(sum) <= limit) yield [-sum]
    return
  }
  for (let value = -limit; value <= limit; value++) {
    for (const rest of zeroSums(size - 1, limit, sum + value)) yield [value, ...rest]
  }
}

/** Every non-empty subset of the members. */
const subsets = (members: readonly number[]) =>
  Array.from({ length: 2 ** members.length - 1 }, (_, mask) =>
    members.filter((_, i) => ((mask + 1) >> i) & 1)
  )

/** Says what is wrong with the plan, or `null`. Plain comparisons: `expect` is slow in loops. */
function planProblem(balances: ReadonlyMap<number, number>): string | null {
  const plan = settle(balances)
  for (const { from, to, amount } of plan) {
    if (!(amount > 0)) return "a row without money"
    if (amount > -balances.get(from)!) return `${from} pays more than they owe`
    if (amount > balances.get(to)!) return `${to} receives more than they are owed`
  }
  const after = plan.reduce(applyTransfer, balances)
  if ([...after.values()].some((balance) => balance !== 0)) return "debts are left"
  for (const paid of plan) {
    const rest = JSON.stringify(settle(applyTransfer(balances, paid)))
    if (rest !== JSON.stringify(plan.filter((row) => row !== paid))) {
      return `paying ${paid.from} > ${paid.to} changes the other rows`
    }
  }
  const fewest = fewestTransfers([...balances.values()])
  return plan.length === fewest ? null : `${plan.length} transfers instead of ${fewest}`
}

describe("every possible set of balances", () => {
  it.each([
    [2, 50, 101],
    [3, 20, 1_261],
    [4, 9, 4_579],
    [5, 5, 8_801],
    [6, 3, 9_331],
    [7, 2, 8_135],
  ])(
    "%i people, up to ±%i each, %i cases: fewest transfers, rows stay after a payment",
    (size, limit, total) => {
      let cases = 0
      for (const values of zeroSums(size, limit)) {
        const balances = new Map(values.map((value, i) => [i + 1, value]))
        const problem = planProblem(balances)
        if (problem) expect.fail(`${values.join(", ")}: ${problem}`)
        cases++
      }
      expect(cases).toBe(total)
    }
  )
})

describe("every possible pair of expenses of three people", () => {
  it.each([
    ["kopecks", STEP_KOPECK],
    ["roubles", STEP_ROUBLE],
  ])("any payers, any participants, amounts that do not divide: %s", (_, step) => {
    const members = [1, 2, 3]
    const single = members.flatMap((payer) =>
      subsets(members).flatMap((participants) =>
        [3, 4, 5, 7, 10].map((units) => {
          const amount = units * step
          const shares = [...splitEqual(amount, participants, payer, step)]
          return {
            category: "food",
            amount,
            payer,
            shares: shares.map(([member, amount]) => ({ member, amount })),
          }
        })
      )
    )
    for (const one of single) {
      for (const two of single) {
        const state = computeState(members, [one, two], [])
        const want = netDebts(members, [one, two], [])
        const got = new Map(state.members.map((row) => [row.member, row.balance]))
        const wrong = members.some((member) => got.get(member) !== want.get(member))
        const problem = wrong ? "balances differ" : planProblem(want)
        if (problem) expect.fail(`${JSON.stringify([one, two])}: ${problem}`)
      }
    }
    expect(single).toHaveLength(105)
  })
})

describe("every equal split", () => {
  it("for 1 to 20 people, any remainder, the payer inside or outside", () => {
    for (let size = 1; size <= 20; size++) {
      const members = Array.from({ length: size }, (_, i) => i + 1)
      for (let units = size; units <= size * 3; units++) {
        for (const payer of [...members, 99]) {
          for (const step of [STEP_KOPECK, STEP_ROUBLE]) {
            const got = splitEqual(units * step, members, payer, step)
            const want = dealEqually(units * step, members, payer, step)
            const same = members.every((member) => got.get(member) === want.get(member))
            if (!same) expect.fail(`${units} units, ${size} people, payer ${payer}`)
          }
        }
      }
    }
  })
})

describe("every transfer between two people", () => {
  it("counts as too much exactly what goes beyond the debt, also to the wrong person", () => {
    for (const [sender, receiver, rest] of zeroSums(3, 6)) {
      const balances = new Map([sender!, receiver!, rest!].map((b, i) => [i + 1, b]))
      // Kopeck by kopeck: useful while the sender still owes and the receiver is still owed.
      let useful = 0
      while (sender! + useful < 0 && receiver! - useful > 0) useful++
      for (let amount = 1; amount <= 15; amount++) {
        const got = overpayment(balances, { from: 1, to: 2, amount })
        if (got !== Math.max(amount - useful, 0)) {
          expect.fail(`${sender} pays ${amount} to ${receiver}: ${got} too much`)
        }
      }
    }
  })
})
