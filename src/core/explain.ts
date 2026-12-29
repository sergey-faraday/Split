/**
 * Data behind the page "How it was calculated": what the group would transfer without netting.
 *
 * @module core/explain
 */

import type { LedgerExpense } from "./ledger"
import type { MemberNo } from "./split"

/** A debt that one expense creates between a participant and the payer. */
interface DirectDebt<E extends LedgerExpense = LedgerExpense> {
  from: MemberNo
  to: MemberNo
  amount: number
  /** Expense that created the debt. */
  expense: E
}

/** What a member would receive and give away if every debt was paid separately. */
export interface DirectTotals {
  member: MemberNo
  receives: number
  gives: number
}

/** Lists debts expense by expense, without simplification. The payer's own share is not a debt. */
export function directDebts<E extends LedgerExpense>(
  expenses: readonly E[]
): DirectDebt<E>[] {
  return expenses.flatMap((expense) =>
    expense.shares
      .filter((share) => share.member !== expense.payer)
      .map((share) => ({
        from: share.member,
        to: expense.payer,
        amount: share.amount,
        expense,
      }))
  )
}

/**
 * Sums direct debts by member. `receives − gives` equals `paid − share`, which proves that the
 * short plan leads everybody to the same result.
 */
export function directTotals(
  members: readonly MemberNo[],
  debts: readonly DirectDebt[]
): DirectTotals[] {
  const rows = new Map(members.map((m) => [m, { member: m, receives: 0, gives: 0 }]))
  for (const debt of debts) {
    rows.get(debt.to)!.receives += debt.amount
    rows.get(debt.from)!.gives += debt.amount
  }
  return [...rows.values()]
}
