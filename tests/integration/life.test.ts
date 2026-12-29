/**
 * Random life of a group through the real actions and the real database. The independent model
 * of `tests/support/oracle.ts` keeps its own journal and must agree after every step.
 *
 * The name of a test says how to repeat it with the same steps, for example
 * `SEED=123 FUZZ=1 pnpm vitest run tests/integration/life.test.ts -t "group 3"`.
 */
import { randomUUID } from "node:crypto"
import { describe, expect, it } from "vitest"
import { CATEGORY_IDS } from "@/contract/categories"
import type { AddExpenseInput } from "@/contract/schemas"
import type { GroupView } from "@/contract/views"
import {
  addExpense,
  markTransfer,
  reviseExpense,
  voidExpense,
  voidTransfer,
} from "@/server/actions/ledger"
import { listGroups } from "@/server/dal/groups"
import {
  dealEqually,
  fewestTransfers,
  FUZZ,
  netDebts,
  type OracleExpense,
  SEED as CHOSEN_SEED,
  type OracleTransfer,
} from "../support/oracle"
import { as, type Outcome } from "./support/browser"
import {
  inviteToken,
  joinBy,
  newGroup,
  newPerson,
  view,
  type Person,
} from "./support/people"

const SEED = CHOSEN_SEED ?? Date.now() % 1_000_000
const NAMES = ["Аня", "Боря", "Вера", "Гена", "Дима", "Ева"]

/** Repeatable random numbers (mulberry32). */
function randomFrom(seed: number) {
  let state = seed
  const next = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1))
  const pick = <T>(list: readonly T[]): T => list[int(0, list.length - 1)]!
  const some = <T>(list: readonly T[]): T[] => {
    const chosen = list.filter(() => next() < 0.5)
    return chosen.length > 0 ? chosen : [pick(list)]
  }
  return { int, pick, some }
}

/** Unwraps a successful outcome. */
function ok<T>(outcome: Outcome<T>): T {
  if (outcome.kind !== "ok") throw new Error(JSON.stringify(outcome))
  return outcome.data
}

/** What the model remembers of an expense besides the money. */
interface KnownExpense extends OracleExpense {
  title: string
  category: string
  author: number
  replacesId: string | null
}

/** What the model remembers of a transfer. */
interface KnownTransfer extends OracleTransfer {
  author: number
}

/** A group with its people, the actions they take and the model that follows them. */
class Life {
  /** Active records. */
  readonly expenses = new Map<string, KnownExpense>()
  readonly transfers = new Map<string, KnownTransfer>()
  /** Voided records with the member who voided them: they stay in the history. */
  readonly voided = new Map<string, (KnownExpense | KnownTransfer) & { by: number }>()

  private constructor(
    readonly group: string,
    readonly people: Person[],
    readonly step: number,
    readonly random: ReturnType<typeof randomFrom>
  ) {}

  static async start(size: number, step: number, seed: number): Promise<Life> {
    const people = await Promise.all(NAMES.slice(0, size).map(newPerson))
    const group = await newGroup(people[0]!, step === 1)
    const token = await inviteToken(people[0]!, group)
    for (const person of people.slice(1)) await joinBy(person, token)
    return new Life(group, people, step, randomFrom(seed))
  }

  /** Join numbers of the members. */
  get members(): number[] {
    return this.people.map((_, i) => i + 1)
  }

  person(no: number): Person {
    return this.people[no - 1]!
  }

  /** Kopecks as a person types them. */
  typed(amount: number): string {
    const roubles = Math.trunc(amount / 100)
    return this.step === 100
      ? String(roubles)
      : `${roubles},${String(amount % 100).padStart(2, "0")}`
  }

  /** Random fields of an expense together with what the model expects from them. */
  expense(): {
    input: Omit<AddExpenseInput, "groupId" | "key">
    model: Omit<KnownExpense, "author" | "replacesId">
  } {
    const { int, pick, some } = this.random
    const payer = pick(this.members)
    const members = some(this.members)
    const manual = int(0, 1) === 1
    const shares = manual
      ? members.map((member) => ({ member, amount: int(1, 99_999) * this.step }))
      : []
    const amount = manual
      ? shares.reduce((sum, share) => sum + share.amount, 0)
      : int(members.length, pick([10, 1_000, 5_000_000])) * this.step
    const dealt = dealEqually(amount, members, payer, this.step)
    const category = pick(CATEGORY_IDS)
    const title = `Расход ${int(1, 1_000)}`
    return {
      input: {
        title,
        amount: this.typed(amount),
        category,
        payer,
        split: manual
          ? {
              mode: "manual",
              shares: shares.map((s) => ({ ...s, amount: this.typed(s.amount) })),
            }
          : { mode: "equal", members },
      },
      model: {
        title,
        category,
        amount,
        payer,
        shares: manual
          ? shares
          : [...dealt].map(([member, amount]) => ({ member, amount })),
      },
    }
  }

  async add(): Promise<void> {
    const author = this.random.pick(this.members)
    const { input, model } = this.expense()
    const { id } = ok(
      await as(this.person(author), () =>
        addExpense({ groupId: this.group, key: randomUUID(), ...input })
      )
    )
    this.expenses.set(id, { ...model, author, replacesId: null })
  }

  async revise(): Promise<void> {
    const old = this.random.pick([...this.expenses.keys()])
    const { input, model } = this.expense()
    const author = this.allowed(old)
    const { id } = ok(
      await as(this.person(author), () =>
        reviseExpense({
          groupId: this.group,
          key: randomUUID(),
          expenseId: old,
          ...input,
        })
      )
    )
    this.bury(this.expenses, old, author)
    this.expenses.set(id, { ...model, author, replacesId: old })
  }

  async voidExpense(): Promise<void> {
    const id = this.random.pick([...this.expenses.keys()])
    const by = this.allowed(id)
    const input = { groupId: this.group, expenseId: id }
    ok(await as(this.person(by), () => voidExpense(input)))
    this.bury(this.expenses, id, by)
  }

  /** Moves a record from the active ones to the voided ones. */
  private bury(
    active: Map<string, KnownExpense> | Map<string, KnownTransfer>,
    id: string,
    by: number
  ): void {
    this.voided.set(id, { ...active.get(id)!, by })
    active.delete(id)
  }

  /** Somebody who may change the expense: its author, its payer or the creator. */
  private allowed(id: string): number {
    const { author, payer } = this.expenses.get(id)!
    return this.random.pick([author, payer, 1])
  }

  /** Records a transfer as one of its sides. */
  async transfer(kind: "plan" | "actual", row: OracleTransfer): Promise<void> {
    const author = this.random.pick([row.from, row.to])
    const who = this.person(author)
    const { from, to } = row
    const amount = this.typed(row.amount)
    const input = { groupId: this.group, key: randomUUID(), kind, from, to, amount }
    const send = (lastSeen: string | null) =>
      as(who, () => markTransfer({ ...input, lastSeen }))
    let outcome = await send(null)
    // The same money may be sent twice on purpose: the person confirms it.
    while (outcome.kind === "refused" && outcome.duplicate) {
      outcome = await send(outcome.duplicate.id)
    }
    this.transfers.set(ok(outcome).id, { from, to, amount: row.amount, author })
  }

  /** A transfer that nobody asked for: too much, too little, to the wrong person. */
  async anyTransfer(): Promise<void> {
    const { int, pick } = this.random
    const from = pick(this.members)
    const to = pick(this.members.filter((member) => member !== from))
    await this.transfer("actual", { from, to, amount: int(1, 500_000) * this.step })
  }

  async voidTransfer(): Promise<void> {
    const id = this.random.pick([...this.transfers.keys()])
    const { from, to } = this.transfers.get(id)!
    const by = this.random.pick([from, to, 1])
    const input = { groupId: this.group, transferId: id }
    ok(await as(this.person(by), () => voidTransfer(input)))
    this.bury(this.transfers, id, by)
  }

  /** One random step. */
  async act(): Promise<string> {
    const { pick } = this.random
    const { plan } = (await view(this.people[0]!, this.group)).state
    const steps: [string, () => Promise<void>][] = [
      ["add", () => this.add()],
      ["add", () => this.add()],
      ["any transfer", () => this.anyTransfer()],
    ]
    if (this.expenses.size > 0) {
      steps.push(["revise", () => this.revise()], ["void", () => this.voidExpense()])
    }
    if (this.transfers.size > 0) steps.push(["void transfer", () => this.voidTransfer()])
    if (plan.length > 0) {
      const row = pick(plan)
      steps.push(["plan", () => this.transfer("plan", row)])
      steps.push(["plan", () => this.transfer("plan", row)])
    }
    const [name, run] = pick(steps)
    await run()
    return name
  }

  /** Compares everything the pages show with the model. */
  async check(where: string): Promise<void> {
    const expenses = [...this.expenses.values()]
    const want = netDebts(this.members, expenses, [...this.transfers.values()])
    const reader = this.random.pick(this.people)
    const group = await view(reader, this.group)
    const { state } = group
    expect(new Map(state.members.map((row) => [row.member, row.balance])), where).toEqual(
      want
    )
    expect(state.total, where).toBe(expenses.reduce((sum, e) => sum + e.amount, 0))
    expect(state.plan.length, where).toBe(fewestTransfers([...want.values()]))
    const byCategory: Record<string, number> = {}
    for (const { category, amount } of expenses) {
      byCategory[category] = (byCategory[category] ?? 0) + amount
    }
    expect(
      Object.fromEntries(state.categories.map((row) => [row.category, row.amount])),
      where
    ).toEqual(byCategory)
    this.checkHistory(group, where)
    const listed = await Promise.all(this.people.map(({ id }) => listGroups(id)))
    expect(
      listed.map(([group]) => group!.balance),
      `${where}, list of groups`
    ).toEqual([...want.values()])
  }

  /** Compares every record ever made, the voided ones included, field by field. */
  private checkHistory({ expenses, transfers }: GroupView, where: string): void {
    const shown = [...expenses, ...transfers].map(({ id, voided, ...record }) => {
      const by = voided && { by: voided.author }
      if (!("shares" in record)) {
        const { from, to, amount, author } = record
        return [id, { from, to, amount, author, ...by }]
      }
      const { title, category, amount, payer, author, replacesId } = record
      const shares = new Map(record.shares.map((share) => [share.member, share.amount]))
      return [id, { title, category, amount, payer, author, replacesId, shares, ...by }]
    })
    const known = [...this.expenses, ...this.transfers, ...this.voided].map(
      ([id, record]) => {
        if (!("shares" in record)) return [id, record]
        const shares = new Map(record.shares.map((share) => [share.member, share.amount]))
        return [id, { ...record, shares }]
      }
    )
    expect(Object.fromEntries(shown), `${where}, history`).toEqual(
      Object.fromEntries(known)
    )
  }

  /** Everybody pays by the plan until nothing is left. */
  async settle(): Promise<void> {
    const { state } = await view(this.people[0]!, this.group)
    for (let left = state.plan.length; left > 0; left--) {
      const { plan } = (await view(this.people[0]!, this.group)).state
      expect(plan).toHaveLength(left)
      await this.transfer("plan", this.random.pick(plan))
    }
    const after = (await view(this.people[0]!, this.group)).state
    expect(after.plan).toEqual([])
    expect(after.members.every((row) => row.balance === 0)).toBe(true)
    expect(after.total).toBe(state.total)
  }
}

const groups = Array.from({ length: 4 * FUZZ }, (_, i) => ({
  number: i + 1,
  size: 2 + (i % 5),
  step: i % 2 === 0 ? 100 : 1,
}))
const REPEAT = `SEED=${SEED} FUZZ=${FUZZ}`

describe(`random life, ${REPEAT}`, () => {
  it.each(groups)(
    "group $number, $size people, step $step: agrees with the model and settles",
    { timeout: 60_000 },
    async ({ number, size, step }) => {
      const life = await Life.start(size, step, SEED + number)
      for (let i = 1; i <= 40; i++) {
        const name = await life.act()
        await life.check(`${REPEAT}, group ${number}, step ${i}: ${name}`)
      }
      await life.settle()
      await life.check(`${REPEAT}, group ${number}, settled`)
    }
  )

  it("loses nothing when everybody writes at once", { timeout: 60_000 }, async () => {
    const life = await Life.start(6, 1, SEED)
    for (let round = 1; round <= 3; round++) {
      await Promise.all(
        Array.from({ length: 24 }, (_, i) =>
          i % 3 === 0 ? life.anyTransfer() : life.add()
        )
      )
      await life.check(`${REPEAT}, round ${round}`)
    }
    await life.settle()
  })
})
