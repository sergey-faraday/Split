/**
 * Writes expenses. A correction never edits a row: it voids the old version and inserts a new one.
 *
 * @module server/dal/expenses
 */

import "server-only"
import { and, eq } from "drizzle-orm"
import type { z } from "zod"
import type { addExpenseSchema } from "@/contract/schemas"
import type { ExpenseView, GroupView } from "@/contract/views"
import { CoreError } from "@/core/errors"
import { assertBalanceLimit, computeTotals } from "@/core/ledger"
import { MAX_ACTIVE_EXPENSES } from "@/core/limits"
import { parseRubles, parseShare } from "@/core/money"
import { checkManualShares, splitEqual, type Shares } from "@/core/split"
import { canChangeExpense } from "@/lib/permissions"
import { expenses, expenseShares, expenseVoids } from "@/server/db/schema"
import type { GroupCtx } from "./access"
import { active, loadForWrite } from "./journal"
import { AccessDenied, Refusal } from "./refusal"

/** Validated fields of the expense form. */
type ExpenseFields = Omit<z.output<typeof addExpenseSchema>, "groupId">

/** Runs a core function and attaches its refusal to a form field. */
function onField<T>(field: string, run: () => T): T {
  try {
    return run()
  } catch (error) {
    if (error instanceof CoreError) throw new Refusal(error.code, { field })
    throw error
  }
}

/** Refuses a join number that does not exist in the group. */
function assertMember(group: GroupView, no: number, field: string): void {
  if (!group.members.some((member) => member.no === no)) {
    throw new Refusal("not_a_member", { field })
  }
}

/** Turns the fields of the form into an amount and exact shares. */
function calculate(
  group: GroupView,
  input: ExpenseFields
): { amount: number; shares: Shares } {
  const amount = onField("amount", () => parseRubles(input.amount, group.step))
  assertMember(group, input.payer, "payer")
  const { split } = input
  if (split.mode === "equal") {
    split.members.forEach((no) => assertMember(group, no, "split"))
    return {
      amount,
      shares: onField("split", () =>
        splitEqual(amount, split.members, input.payer, group.step)
      ),
    }
  }
  const typed = split.shares.map((share) => {
    assertMember(group, share.member, "split")
    const field = `shares.${share.member}`
    return [
      share.member,
      onField(field, () => parseShare(share.amount, group.step)),
    ] as const
  })
  return {
    amount,
    shares: onField("split", () => checkManualShares(amount, typed, group.step)),
  }
}

/** Compares a saved expense with a request of the same author that carries the same key. */
function isSameExpense(
  ctx: GroupCtx,
  saved: ExpenseView,
  input: ExpenseFields,
  amount: number,
  shares: Shares,
  replacesId: string | null
): boolean {
  return (
    saved.author === ctx.me &&
    saved.title === input.title &&
    saved.category === input.category &&
    saved.amount === amount &&
    saved.payer === input.payer &&
    saved.splitMode === input.split.mode &&
    saved.replacesId === replacesId &&
    saved.shares.length === shares.size &&
    saved.shares.every((share) => shares.get(share.member) === share.amount)
  )
}

/**
 * Finds an expense that the current member may change.
 *
 * @throws {AccessDenied} When the record is not in this group or the member has no right to it.
 */
function findChangeable(ctx: GroupCtx, group: GroupView, expenseId: string): ExpenseView {
  const expense = group.expenses.find((item) => item.id === expenseId)
  if (!expense || !canChangeExpense(expense, ctx)) throw new AccessDenied()
  return expense
}

/** Checks the balance limit for the journal without `removed` and with `added`. */
function checkBalances(
  group: GroupView,
  removed: string | null,
  added: { amount: number; payer: number; shares: Shares; category: string } | null
): void {
  const list = active(group.expenses).filter((expense) => expense.id !== removed)
  const next = added && {
    ...added,
    shares: [...added.shares].map(([member, amount]) => ({ member, amount })),
  }
  assertBalanceLimit(
    computeTotals(
      group.members.map((member) => member.no),
      next ? [...list, next] : list,
      active(group.transfers)
    )
  )
}

/**
 * Saves a new expense or, with `previousId`, a corrected version of an existing one.
 *
 * The order of checks: right to change, fields, repeated request, state of the previous version,
 * quota, balance limit.
 *
 * @returns Id of the saved expense. A repeated request returns the id of the first one.
 */
export async function saveExpense(
  ctx: GroupCtx,
  input: ExpenseFields,
  previousId: string | null = null
): Promise<string> {
  const repeated = await findIdByKey(ctx, input.key)
  const group = await loadForWrite(ctx, [previousId, repeated])
  const previous = previousId ? findChangeable(ctx, group, previousId) : null
  const { amount, shares } = calculate(group, input)

  if (repeated) {
    const saved = group.expenses.find((expense) => expense.id === repeated)!
    if (isSameExpense(ctx, saved, input, amount, shares, previousId)) return repeated
    throw new Refusal("key_reused")
  }

  if (previous?.voided) throw new Refusal("already_voided")
  if (!previous && active(group.expenses).length >= MAX_ACTIVE_EXPENSES) {
    throw new Refusal("expenses_quota")
  }
  checkBalances(group, previousId, { ...input, amount, shares })

  if (previousId) await insertVoid(ctx, previousId)
  const [saved] = await ctx.tx
    .insert(expenses)
    .values({
      groupId: ctx.groupId,
      title: input.title,
      category: input.category,
      amount,
      payerNo: input.payer,
      splitMode: input.split.mode,
      authorNo: ctx.me,
      replacesId: previousId,
      key: input.key,
    })
    .returning({ id: expenses.id })
  await ctx.tx.insert(expenseShares).values(
    [...shares].map(([memberNo, share]) => ({
      expenseId: saved!.id,
      groupId: ctx.groupId,
      memberNo,
      amount: share,
    }))
  )
  return saved!.id
}

/**
 * Voids an expense: it stays in the history and leaves the calculation.
 *
 * The member who has voided it already gets the same success again: the first answer may have been
 * lost. Anybody else, and the author of a correction, learns that the record is out of date.
 */
export async function voidExpense(ctx: GroupCtx, expenseId: string): Promise<void> {
  const group = await loadForWrite(ctx, [expenseId])
  const expense = findChangeable(ctx, group, expenseId)
  if (expense.voided) {
    if (expense.voided.author === ctx.me && !expense.replacedById) return
    throw new Refusal("already_voided")
  }
  checkBalances(group, expenseId, null)
  await insertVoid(ctx, expenseId)
}

/** Finds an expense saved earlier by the same form. */
async function findIdByKey(ctx: GroupCtx, key: string): Promise<string | undefined> {
  const [row] = await ctx.tx
    .select({ id: expenses.id })
    .from(expenses)
    .where(and(eq(expenses.groupId, ctx.groupId), eq(expenses.key, key)))
  return row?.id
}

/** Appends a void record. */
async function insertVoid(ctx: GroupCtx, expenseId: string): Promise<void> {
  await ctx.tx
    .insert(expenseVoids)
    .values({ expenseId, groupId: ctx.groupId, authorNo: ctx.me })
}
