/**
 * State of a group derived from its journal.
 *
 * Balances are never stored: they are always computed from active expenses and transfers, so a
 * correction or a void needs no special code. The same functions back the pages, the write
 * checks under the group lock and the tests.
 *
 * @module core/ledger
 */

import { CoreError } from "./errors"
import { BALANCE_LIMIT } from "./limits"
import { assertAmount, type AmountStep } from "./money"
import { settle, type PlanRow } from "./settle"
import type { MemberNo } from "./split"

/** An active expense as the core needs it. */
export interface LedgerExpense {
  category: string
  amount: number
  payer: MemberNo
  /** Positive shares that add up to `amount`. */
  shares: readonly { member: MemberNo; amount: number }[]
}

/** An active transfer between two members. */
export interface LedgerTransfer {
  from: MemberNo
  to: MemberNo
  amount: number
}

/** How the balance of one member adds up: `paid − share + sent − received`. */
export interface MemberTotals {
  member: MemberNo
  /** Paid for the group. */
  paid: number
  /** Own share in all expenses. */
  share: number
  /** Sent to other members. */
  sent: number
  /** Received from other members. */
  received: number
  /** Positive: to receive. Negative: to pay. */
  balance: number
}

/** Everything the pages show about money, computed from the journal. */
export interface LedgerState {
  /** Sum of active expenses. Transfers are not expenses and never change it. */
  total: number
  /** Sum of active expenses by category, largest first. */
  categories: { category: string; amount: number }[]
  /** One row per member in join order. Balances add up to zero. */
  members: MemberTotals[]
  /** The shortest list of transfers that settles the group. */
  plan: PlanRow[]
}

/** Extracts balances by member from ledger rows. */
export function balancesOf(rows: readonly MemberTotals[]): Map<MemberNo, number> {
  return new Map(rows.map((row) => [row.member, row.balance]))
}

/**
 * Sums the journal up for every member.
 *
 * @param members - Join numbers of all members of the group.
 * @param expenses - Active expenses only.
 * @param transfers - Active transfers only.
 */
export function computeTotals(
  members: readonly MemberNo[],
  expenses: Iterable<LedgerExpense>,
  transfers: Iterable<LedgerTransfer>
): MemberTotals[] {
  const rows = new Map(
    [...members]
      .sort((a, b) => a - b)
      .map((member) => [
        member,
        { member, paid: 0, share: 0, sent: 0, received: 0, balance: 0 } as MemberTotals,
      ])
  )
  /** A record that mentions an unknown member means corrupted data: fail loudly. */
  const row = (member: MemberNo): MemberTotals => {
    const found = rows.get(member)
    if (!found) throw new Error(`Member ${member} is not in the group`)
    return found
  }
  for (const expense of expenses) {
    row(expense.payer).paid += expense.amount
    for (const share of expense.shares) row(share.member).share += share.amount
  }
  for (const transfer of transfers) {
    row(transfer.from).sent += transfer.amount
    row(transfer.to).received += transfer.amount
  }
  for (const r of rows.values()) r.balance = r.paid - r.share + r.sent - r.received
  return [...rows.values()]
}

/** Computes the complete {@link LedgerState} of a group. */
export function computeState(
  members: readonly MemberNo[],
  expenses: readonly LedgerExpense[],
  transfers: readonly LedgerTransfer[]
): LedgerState {
  const totals = computeTotals(members, expenses, transfers)
  const byCategory = new Map<string, number>()
  let total = 0
  for (const expense of expenses) {
    total += expense.amount
    byCategory.set(
      expense.category,
      (byCategory.get(expense.category) ?? 0) + expense.amount
    )
  }
  return {
    total,
    categories: [...byCategory]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount || (a.category < b.category ? -1 : 1)),
    members: totals,
    plan: settle(balancesOf(totals)),
  }
}

/** Finds the plan row with exactly the same sides and amount. */
export function matchesPlan(plan: readonly PlanRow[], transfer: LedgerTransfer): boolean {
  return plan.some(
    (row) =>
      row.from === transfer.from &&
      row.to === transfer.to &&
      row.amount === transfer.amount
  )
}

/**
 * Checks the amount of a transfer. A row of the plan may be larger than any single record,
 * because it sums many of them up; everything else obeys the usual cap.
 *
 * The dialog and the server call the same function, so they never disagree about a sum.
 *
 * @throws {CoreError} The codes of `assertAmount`.
 */
export function assertTransferAmount(
  plan: readonly PlanRow[],
  transfer: LedgerTransfer,
  step: AmountStep
): void {
  if (!matchesPlan(plan, transfer)) assertAmount(transfer.amount, step)
}

/**
 * Refuses a state in which somebody's balance left the ±30 000 000 000 ₽ range.
 *
 * Checked after a new, corrected or voided expense, an off-plan transfer and a voided transfer.
 * Marking a plan row is exempt: it never increases anyone's absolute balance.
 *
 * @throws {CoreError} `balance_limit`.
 */
export function assertBalanceLimit(rows: readonly MemberTotals[]): void {
  if (rows.some((row) => Math.abs(row.balance) > BALANCE_LIMIT)) {
    throw new CoreError("balance_limit")
  }
}

/**
 * How much of a transfer goes beyond the debt it repays.
 *
 * The debt is the smaller of what the sender owes and what the receiver is owed, so a transfer
 * to the wrong person is reported as well. The excess comes back as a reverse row of the plan.
 *
 * @returns Excess in kopecks, 0 when the transfer only reduces the debt.
 */
export function overpayment(
  balances: ReadonlyMap<MemberNo, number>,
  transfer: LedgerTransfer
): number {
  const debt = Math.max(-(balances.get(transfer.from) ?? 0), 0)
  const credit = Math.max(balances.get(transfer.to) ?? 0, 0)
  return Math.max(transfer.amount - Math.min(debt, credit), 0)
}

/** Balances after one more transfer. The input map is not modified. */
export function applyTransfer(
  balances: ReadonlyMap<MemberNo, number>,
  transfer: LedgerTransfer
): Map<MemberNo, number> {
  const next = new Map(balances)
  next.set(transfer.from, (next.get(transfer.from) ?? 0) + transfer.amount)
  next.set(transfer.to, (next.get(transfer.to) ?? 0) - transfer.amount)
  return next
}
