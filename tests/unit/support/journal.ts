/**
 * A minimal in-memory journal built on the core functions.
 *
 * It replays the operations of the golden vectors and is reused by property tests. The order of
 * checks mirrors `src/server/dal`: amount, members, plan match, balance limit.
 */
import {
  assertBalanceLimit,
  computeState,
  matchesPlan,
  type LedgerExpense,
  type LedgerState,
  type LedgerTransfer,
} from "@/core/ledger"
import {
  assertAmount,
  assertMultiple,
  assertPositive,
  type AmountStep,
} from "@/core/money"
import { checkManualShares, splitEqual } from "@/core/split"

/** One operation in the format of `tests/fixtures/golden.json`. */
export type Op =
  | {
      op: "expense"
      id: number
      category: string
      amount: number
      payer: number
      mode: string
      participants?: number[]
      shares?: Record<string, number>
      replaces?: number | null
    }
  | {
      op: "transfer"
      id: number
      from: number
      to: number
      amount: number
      kind?: string
    }
  | { op: "cancel_transfer"; id: number }
  | { op: "delete_expense"; id: number }

/** A refusal of the journal itself, with the same codes as in the golden vectors. */
class JournalError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

/** Journal of one group. Every method either applies the operation or throws and changes nothing. */
export class Journal {
  private expenses = new Map<number, LedgerExpense>()
  private transfers = new Map<number, LedgerTransfer>()
  private gone = new Set<string>()

  constructor(
    readonly members: number[],
    readonly step: AmountStep
  ) {}

  /** Current state computed by the core. */
  get state(): LedgerState {
    return computeState(
      this.members,
      [...this.expenses.values()],
      [...this.transfers.values()]
    )
  }

  /** Applies one operation. */
  apply(op: Op): void {
    if (op.op === "expense") this.expense(op)
    else if (op.op === "transfer") this.transfer(op)
    else if (op.op === "cancel_transfer") {
      this.remove("transfer", this.transfers, op.id, "already_cancelled")
    } else this.remove("expense", this.expenses, op.id, "already_deleted")
  }

  private member(no: number): void {
    if (!this.members.includes(no)) throw new JournalError("not_member")
  }

  /** Commits a change if it keeps balances inside the limit, rolls it back otherwise. */
  private guarded(change: () => void): void {
    const before = [
      new Map(this.expenses),
      new Map(this.transfers),
      new Set(this.gone),
    ] as const
    try {
      change()
      assertBalanceLimit(this.state.members)
    } catch (error) {
      ;[this.expenses, this.transfers, this.gone] = before
      throw error
    }
  }

  private expense(op: Extract<Op, { op: "expense" }>): void {
    assertAmount(op.amount, this.step)
    this.member(op.payer)
    const manual = Object.entries(op.shares ?? {}).map(
      ([k, v]) => [Number(k), v] as const
    )
    const listed = op.mode === "equal" ? op.participants! : manual.map(([m]) => m)
    listed.forEach((no) => this.member(no))
    const shares =
      op.mode === "equal"
        ? splitEqual(op.amount, op.participants!, op.payer, this.step)
        : checkManualShares(op.amount, manual, this.step)
    this.guarded(() => {
      if (op.replaces != null) {
        this.drop("expense", this.expenses, op.replaces, "already_deleted")
      }
      this.expenses.set(op.id, {
        category: op.category,
        amount: op.amount,
        payer: op.payer,
        shares: [...shares].map(([member, amount]) => ({ member, amount })),
      })
    })
  }

  private transfer(op: Extract<Op, { op: "transfer" }>): void {
    assertPositive(op.amount)
    assertMultiple(op.amount, this.step)
    this.member(op.from)
    this.member(op.to)
    if (op.from === op.to) throw new JournalError("self_transfer")
    const onPlan = matchesPlan(this.state.plan, op)
    if (op.kind === "plan" && !onPlan) throw new JournalError("plan_changed")
    if (onPlan) {
      this.transfers.set(op.id, op)
      return
    }
    assertAmount(op.amount, this.step)
    this.guarded(() => this.transfers.set(op.id, op))
  }

  private remove<T>(kind: string, map: Map<number, T>, id: number, again: string): void {
    this.guarded(() => this.drop(kind, map, id, again))
  }

  private drop<T>(kind: string, map: Map<number, T>, id: number, again: string): void {
    if (this.gone.has(`${kind}:${id}`)) throw new JournalError(again)
    if (!map.delete(id)) throw new JournalError("not_found")
    this.gone.add(`${kind}:${id}`)
  }
}

/** Runs a callback and returns the code of the refusal, or `null` when it succeeded. */
export function codeOf(run: () => unknown): string | null {
  try {
    run()
    return null
  } catch (error) {
    return (error as { code?: string }).code ?? String(error)
  }
}
