/**
 * Writes transfers: marks of money already sent outside the service.
 *
 * @module server/dal/transfers
 */

import "server-only"
import { and, eq, sql } from "drizzle-orm"
import type { z } from "zod"
import type { markTransferSchema } from "@/contract/schemas"
import type { GroupView, TransferView } from "@/contract/views"
import { CoreError } from "@/core/errors"
import {
  assertBalanceLimit,
  assertTransferAmount,
  computeTotals,
  matchesPlan,
  type LedgerTransfer,
} from "@/core/ledger"
import { BALANCE_LIMIT, MAX_ACTIVE_TRANSFERS } from "@/core/limits"
import { parseRubles } from "@/core/money"
import { canMarkTransfer, canVoidTransfer } from "@/lib/permissions"
import { transfers, transferVoids } from "@/server/db/schema"
import type { GroupCtx } from "./access"
import { active, loadForWrite } from "./journal"
import { AccessDenied, Refusal } from "./refusal"

/** Validated fields of the transfer form. */
type TransferFields = Omit<z.output<typeof markTransferSchema>, "groupId">

/** Checks the balance limit for the journal with the given list of transfers. */
function checkBalances(group: GroupView, list: readonly LedgerTransfer[]): void {
  assertBalanceLimit(
    computeTotals(
      group.members.map((member) => member.no),
      active(group.expenses),
      list
    )
  )
}

/** Runs an amount check and attaches its refusal to the amount field. */
function onAmount<T>(run: () => T): T {
  try {
    return run()
  } catch (error) {
    if (error instanceof CoreError) {
      throw new Refusal(error.code, { field: "amount", context: { orPlan: true } })
    }
    throw error
  }
}

/** Tells whether two transfers have the same sides and amount. */
const isSame = (a: LedgerTransfer, b: LedgerTransfer) =>
  a.from === b.from && a.to === b.to && a.amount === b.amount

/**
 * Finds an active transfer that looks the same and was marked after the form had been opened.
 *
 * @param lastSeen - Newest transfer that the form knew about. An unknown id means that nothing
 *   was seen, so every such transfer is reported.
 */
function findUnseen(
  group: GroupView,
  transfer: LedgerTransfer,
  lastSeen: string | null
): TransferView | undefined {
  const seen = group.transfers.findIndex((item) => item.id === lastSeen)
  const unseen = seen < 0 ? group.transfers : group.transfers.slice(0, seen)
  return active(unseen).find((item) => isSame(item, transfer))
}

/**
 * Records a transfer.
 *
 * A repeated request is recognised before the plan is consulted, otherwise the retry of a saved
 * mark would be answered with "the plan has changed". Then comes the mark of the other side: both
 * people may record the same money at once. A transfer equal to a plan row has no amount cap and
 * needs no balance check: it only reduces balances.
 *
 * @returns Id of the transfer. A repeated request returns the id of the first one.
 */
export async function markTransfer(
  ctx: GroupCtx,
  input: TransferFields
): Promise<string> {
  const [repeated] = await ctx.tx
    .select()
    .from(transfers)
    .where(and(eq(transfers.groupId, ctx.groupId), eq(transfers.key, input.key)))
  const group = await loadForWrite(ctx, [input.lastSeen])
  for (const side of ["from", "to"] as const) {
    if (!group.members.some((member) => member.no === input[side])) {
      throw new Refusal("not_a_member", { field: side })
    }
  }
  if (input.from === input.to) throw new Refusal("self_transfer", { field: "to" })
  if (!canMarkTransfer(input, ctx)) throw new AccessDenied()

  const amount = onAmount(() => parseRubles(input.amount, ctx.step, BALANCE_LIMIT))
  const transfer = { from: input.from, to: input.to, amount }

  if (repeated) {
    const saved = { from: repeated.fromNo, to: repeated.toNo, amount: repeated.amount }
    if (repeated.authorNo === ctx.me && isSame(saved, transfer)) return repeated.id
    throw new Refusal("key_reused")
  }
  const twin = findUnseen(group, transfer, input.lastSeen)
  if (twin) {
    const { id, author, createdAt } = twin
    throw new Refusal("possible_duplicate", {
      duplicate: { id, amount, author, createdAt },
    })
  }

  const { plan } = group.state
  const onPlan = matchesPlan(plan, transfer)
  if (input.kind === "plan" && !onPlan) throw new Refusal("plan_changed", { plan })
  onAmount(() => assertTransferAmount(plan, transfer, ctx.step))

  const current = active(group.transfers)
  if (current.length >= MAX_ACTIVE_TRANSFERS) throw new Refusal("transfers_quota")
  if (!onPlan) checkBalances(group, [...current, transfer])

  const [saved] = await ctx.tx
    .insert(transfers)
    .values({
      groupId: ctx.groupId,
      fromNo: transfer.from,
      toNo: transfer.to,
      amount,
      authorNo: ctx.me,
      key: input.key,
      // Not the start of the transaction: under the lock this is the order of the commits.
      createdAt: sql`clock_timestamp()`,
    })
    .returning({ id: transfers.id })
  return saved!.id
}

/**
 * Voids a transfer: it stays in the history and leaves the calculation. A repeated request of the
 * same member succeeds again, see `voidExpense`.
 */
export async function voidTransfer(ctx: GroupCtx, transferId: string): Promise<void> {
  const group = await loadForWrite(ctx, [transferId])
  const transfer = group.transfers.find((item) => item.id === transferId)
  if (!transfer || !canVoidTransfer(transfer, ctx)) throw new AccessDenied()
  if (transfer.voided) {
    if (transfer.voided.author === ctx.me) return
    throw new Refusal("already_voided")
  }
  checkBalances(
    group,
    active(group.transfers).filter((item) => item.id !== transferId)
  )
  await ctx.tx
    .insert(transferVoids)
    .values({ transferId, groupId: ctx.groupId, authorNo: ctx.me })
}
