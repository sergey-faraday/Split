/**
 * Data that the transfer dialog needs to show the consequences before saving.
 *
 * @module components/domain/transfer/transfer-context
 */

import type { GroupView } from "@/contract/views"
import { overpayment, type LedgerTransfer } from "@/core/ledger"
import type { AmountStep } from "@/core/money"
import type { PlanRow } from "@/core/settle"
import type { MemberNo } from "@/core/split"
import type { People } from "@/components/domain/shared/member"

/** Two sides and an amount taken from the plan. */
export type TransferPreset = PlanRow

/** Snapshot of the group for the dialog. */
export interface TransferContext extends People {
  groupId: string
  step: AmountStep
  total: number
  balances: { member: MemberNo; balance: number }[]
  plan: PlanRow[]
  /** Active transfers of the reader, the last one of every kind, to notice a repeated mark. */
  recent: { from: MemberNo; to: MemberNo; amount: number; createdAt: string }[]
  /** Id of the newest transfer of the group: a mark made after it is news for the reader. */
  lastSeen: string | null
}

/** Marks that look the same: one direction, one amount. The newest of them comes first. */
function lastMarks(group: GroupView): TransferContext["recent"] {
  const marks = new Map<string, TransferContext["recent"][number]>()
  for (const { voided, from, to, amount, createdAt } of group.transfers) {
    const look = `${from}-${to}-${amount}`
    const mine = from === group.me || to === group.me
    if (mine && !voided && !marks.has(look))
      marks.set(look, { from, to, amount, createdAt })
  }
  return [...marks.values()]
}

/** Picks the data of the dialog from the group. */
export function transferContext(group: GroupView): TransferContext {
  return {
    groupId: group.id,
    step: group.step,
    me: group.me,
    members: group.members,
    total: group.state.total,
    balances: group.state.members.map(({ member, balance }) => ({ member, balance })),
    plan: group.state.plan,
    recent: lastMarks(group),
    lastSeen: group.transfers[0]?.id ?? null,
  }
}

/** Balances before the transfer. */
export const balanceMap = (context: TransferContext) =>
  new Map(context.balances.map((row) => [row.member, row.balance]))

/** How much of a transfer is not covered by the debt. */
export const excessOf = (context: TransferContext, transfer: LedgerTransfer): number =>
  overpayment(balanceMap(context), transfer)
