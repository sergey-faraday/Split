"use server"
/**
 * Actions that change the journal of a group: expenses and transfers.
 *
 * @module server/actions/ledger
 */

import {
  addExpenseSchema,
  markTransferSchema,
  reviseExpenseSchema,
  voidExpenseSchema,
  voidTransferSchema,
} from "@/contract/schemas"
import { saveExpense, voidExpense as annulExpense } from "@/server/dal/expenses"
import {
  markTransfer as saveTransfer,
  voidTransfer as annulTransfer,
} from "@/server/dal/transfers"
import { groupAction } from "./factory"

/** Adds an expense. Any member may add an expense paid by any member. */
export const addExpense = groupAction({
  schema: addExpenseSchema,
  run: async (ctx, input) => ({ id: await saveExpense(ctx, input) }),
})

/** Corrects an expense: voids the previous version and saves a new one linked to it. */
export const reviseExpense = groupAction({
  schema: reviseExpenseSchema,
  run: async (ctx, { expenseId, ...input }) => ({
    id: await saveExpense(ctx, input, expenseId),
  }),
})

/** Voids an expense. */
export const voidExpense = groupAction({
  schema: voidExpenseSchema,
  run: async (ctx, { expenseId }) => {
    await annulExpense(ctx, expenseId)
    return null
  },
})

/** Records a transfer already made outside the service. */
export const markTransfer = groupAction({
  schema: markTransferSchema,
  run: async (ctx, input) => ({ id: await saveTransfer(ctx, input) }),
})

/** Voids a transfer. */
export const voidTransfer = groupAction({
  schema: voidTransferSchema,
  run: async (ctx, { transferId }) => {
    await annulTransfer(ctx, transferId)
    return null
  },
})
