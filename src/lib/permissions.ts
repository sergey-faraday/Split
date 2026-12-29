/**
 * Who may change what. The interface uses these functions to hide actions, the data layer uses
 * the same functions to refuse them, so the two cannot disagree.
 *
 * @module lib/permissions
 */

import type { ExpenseView, TransferView } from "@/contract/views"
import type { MemberNo } from "@/core/split"

/** The member who acts. */
interface Actor {
  me: MemberNo
  isCreator: boolean
}

/**
 * An expense is corrected and voided by its author, its payer or the creator of the group.
 * A participant cannot: otherwise a debtor could void their own debt.
 */
export function canChangeExpense(
  expense: Pick<ExpenseView, "author" | "payer">,
  { me, isCreator }: Actor
): boolean {
  return isCreator || expense.author === me || expense.payer === me
}

/** A transfer is recorded only by one of its sides. */
export function canMarkTransfer(
  transfer: Pick<TransferView, "from" | "to">,
  { me }: Pick<Actor, "me">
): boolean {
  return transfer.from === me || transfer.to === me
}

/** A transfer is voided by either of its sides or by the creator of the group. */
export function canVoidTransfer(
  transfer: Pick<TransferView, "from" | "to">,
  actor: Actor
): boolean {
  return actor.isCreator || canMarkTransfer(transfer, actor)
}
