/**
 * Reads the journal of a group and computes its state.
 *
 * @module server/dal/journal
 */

import "server-only"
import { and, asc, desc, eq, inArray, isNull, or, type Column } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import type { ExpenseView, GroupView, MemberView, TransferView } from "@/contract/views"
import { computeState } from "@/core/ledger"
import {
  expenses,
  expenseShares,
  expenseVoids,
  memberships,
  transfers,
  transferVoids,
} from "@/server/db/schema"
import type { GroupCtx } from "./access"

/** Records that take part in the calculation. */
export const active = <T extends { voided: unknown }>(records: readonly T[]): T[] =>
  records.filter((record) => !record.voided)

/**
 * Which records to load. Pages show the whole history. A write needs the active records and the
 * few it is about: a group may collect thousands of old versions, and they must not slow it down.
 */
type Scope = "all" | readonly string[]

/** Condition for a scope. `voidId` is filled by a join only for voided records. */
const inScope = (scope: Scope, id: Column, voidId: Column) =>
  scope === "all" ? undefined : or(isNull(voidId), inArray(id, [...scope]))

/** Loads members in join order. */
async function loadMembers(ctx: GroupCtx): Promise<MemberView[]> {
  return ctx.tx
    .select({
      no: memberships.memberNo,
      name: memberships.name,
      isCreator: memberships.isCreator,
    })
    .from(memberships)
    .where(eq(memberships.groupId, ctx.groupId))
    .orderBy(asc(memberships.memberNo))
}

/** Loads expenses with their shares, newest first. */
async function loadExpenses(ctx: GroupCtx, scope: Scope): Promise<ExpenseView[]> {
  const next = alias(expenses, "next")
  const rows = await ctx.tx
    .select({
      id: expenses.id,
      title: expenses.title,
      category: expenses.category,
      amount: expenses.amount,
      payer: expenses.payerNo,
      splitMode: expenses.splitMode,
      author: expenses.authorNo,
      createdAt: expenses.createdAt,
      replacesId: expenses.replacesId,
      replacedById: next.id,
      voidAuthor: expenseVoids.authorNo,
      voidAt: expenseVoids.createdAt,
    })
    .from(expenses)
    .leftJoin(expenseVoids, eq(expenseVoids.expenseId, expenses.id))
    .leftJoin(next, eq(next.replacesId, expenses.id))
    .where(
      and(
        eq(expenses.groupId, ctx.groupId),
        inScope(scope, expenses.id, expenseVoids.expenseId)
      )
    )
    .orderBy(desc(expenses.createdAt), desc(expenses.id))
  const shareRows = await ctx.tx
    .select({
      expenseId: expenseShares.expenseId,
      member: expenseShares.memberNo,
      amount: expenseShares.amount,
    })
    .from(expenseShares)
    .leftJoin(expenseVoids, eq(expenseVoids.expenseId, expenseShares.expenseId))
    .where(
      and(
        eq(expenseShares.groupId, ctx.groupId),
        inScope(scope, expenseShares.expenseId, expenseVoids.expenseId)
      )
    )
    .orderBy(asc(expenseShares.memberNo))

  const shares = new Map<string, ExpenseView["shares"]>()
  for (const { expenseId, member, amount } of shareRows) {
    const list = shares.get(expenseId)
    if (list) list.push({ member, amount })
    else shares.set(expenseId, [{ member, amount }])
  }
  return rows.map(({ voidAuthor, voidAt, createdAt, ...row }) => ({
    ...row,
    createdAt: createdAt.toISOString(),
    shares: shares.get(row.id) ?? [],
    voided:
      voidAuthor !== null && voidAt !== null
        ? { author: voidAuthor, at: voidAt.toISOString() }
        : null,
  }))
}

/** Loads transfers, newest first. */
async function loadTransfers(ctx: GroupCtx, scope: Scope): Promise<TransferView[]> {
  const rows = await ctx.tx
    .select({
      id: transfers.id,
      from: transfers.fromNo,
      to: transfers.toNo,
      amount: transfers.amount,
      author: transfers.authorNo,
      createdAt: transfers.createdAt,
      voidAuthor: transferVoids.authorNo,
      voidAt: transferVoids.createdAt,
    })
    .from(transfers)
    .leftJoin(transferVoids, eq(transferVoids.transferId, transfers.id))
    .where(
      and(
        eq(transfers.groupId, ctx.groupId),
        inScope(scope, transfers.id, transferVoids.transferId)
      )
    )
    .orderBy(desc(transfers.createdAt), desc(transfers.id))
  return rows.map(({ voidAuthor, voidAt, createdAt, ...row }) => ({
    ...row,
    createdAt: createdAt.toISOString(),
    voided:
      voidAuthor !== null && voidAt !== null
        ? { author: voidAuthor, at: voidAt.toISOString() }
        : null,
  }))
}

/** Loads the group with its whole history and computes totals, balances and the plan. */
export const loadGroup = (ctx: GroupCtx): Promise<GroupView> => load(ctx, "all")

/**
 * The same for a write: only active records and the listed ones, whatever their state is.
 *
 * @param ids - Records that the write is about. Empty values are skipped.
 */
export const loadForWrite = (
  ctx: GroupCtx,
  ids: readonly (string | null | undefined)[]
): Promise<GroupView> =>
  load(
    ctx,
    ids.filter((id) => id != null)
  )

/** Reads the records of a scope and derives the state from the active ones. */
async function load(ctx: GroupCtx, scope: Scope): Promise<GroupView> {
  const members = await loadMembers(ctx)
  const allExpenses = await loadExpenses(ctx, scope)
  const allTransfers = await loadTransfers(ctx, scope)
  return {
    id: ctx.groupId,
    name: ctx.groupName,
    step: ctx.step,
    me: ctx.me,
    isCreator: ctx.isCreator,
    members,
    expenses: allExpenses,
    transfers: allTransfers,
    state: computeState(
      members.map((member) => member.no),
      active(allExpenses),
      active(allTransfers)
    ),
  }
}
