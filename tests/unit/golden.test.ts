/**
 * Golden vectors: inputs with answers produced by an independent Python implementation, not by
 * this code. A mismatch means that one of the two implementations is wrong.
 */
import { describe, expect, it } from "vitest"
import { parseRubles, type AmountStep } from "@/core/money"
import { settle } from "@/core/settle"
import { splitEqual } from "@/core/split"
import golden from "../fixtures/golden.json"
import { codeOf, Journal, type Op } from "./support/journal"

/** Sections without a `step` field describe groups that count kopecks. */
const stepOf = (vector: object): AmountStep =>
  ((vector as { step?: number }).step ?? 1) as AmountStep

/** Balances and shares are stored in JSON with string keys. */
const numberMap = (object: Record<string, number>) =>
  new Map(Object.entries(object).map(([key, value]) => [Number(key), value]))

describe("golden vectors", () => {
  it("parses amounts", () => {
    for (const vector of [...golden.parse, ...golden.step_parse]) {
      const { input, kop, error } = vector as {
        input: string
        kop?: number
        error?: string
      }
      const where = `${JSON.stringify(input)}, step ${stepOf(vector)}`
      expect(
        codeOf(() => parseRubles(input, stepOf(vector))),
        where
      ).toBe(error ?? null)
      if (!error) expect(parseRubles(input, stepOf(vector)), where).toBe(kop)
    }
  })

  it("splits equally", () => {
    for (const vector of [...golden.split_equal, ...golden.step_split_equal]) {
      const { amount, ids, payer, shares, error } = vector as unknown as {
        amount: number
        ids: number[]
        payer: number
        shares?: Record<string, number>
        error?: string
      }
      const run = () => splitEqual(amount, ids, payer, stepOf(vector))
      expect(codeOf(run), JSON.stringify(vector)).toBe(error ?? null)
      if (shares) expect(run()).toEqual(numberMap(shares))
    }
  })

  it("builds the shortest plan", () => {
    for (const vector of golden.settle) {
      const { balances, plan, error } = vector as unknown as {
        balances: Record<string, number>
        plan?: number[][]
        error?: string
      }
      const run = () => settle(numberMap(balances))
      expect(codeOf(run), JSON.stringify(balances)).toBe(error ?? null)
      if (plan) expect(run().map((row) => [row.from, row.to, row.amount])).toEqual(plan)
    }
  })

  const scenarios = [...golden.scenarios, ...golden.step_scenarios]
  it.each(scenarios.map((s) => [s.name, s] as const))("replays: %s", (_, scenario) => {
    const journal = new Journal(scenario.members, stepOf(scenario))
    for (const op of scenario.ops) journal.apply(op as Op)
    const { total, categories, members, plan } = journal.state
    const want = scenario.expect as unknown as {
      total: number
      by_category: Record<string, number>
      balances: Record<string, number>
      plan: number[][]
    }
    expect(total).toBe(want.total)
    expect(Object.fromEntries(categories.map((c) => [c.category, c.amount]))).toEqual(
      want.by_category
    )
    expect(new Map(members.map((m) => [m.member, m.balance]))).toEqual(
      numberMap(want.balances)
    )
    expect(plan.map((row) => [row.from, row.to, row.amount])).toEqual(want.plan)
  })

  const rejects = [...golden.rejects, ...golden.step_rejects]
  it.each(rejects.map((r) => [r.name, r] as const))("refuses: %s", (_, vector) => {
    const journal = new Journal(vector.members, stepOf(vector))
    for (const op of vector.ops) journal.apply(op as Op)
    const before = journal.state
    expect(codeOf(() => journal.apply(vector.attempt as Op))).toBe(vector.error)
    expect(journal.state).toEqual(before)
  })
})
