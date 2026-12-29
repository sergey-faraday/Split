/**
 * Reads money fields in the browser with the same parser that the server uses.
 *
 * @module lib/amount-field
 */

import { describeError, type ErrorContext } from "@/contract/errors"
import { CoreError } from "@/core/errors"
import { assertTransferAmount } from "@/core/ledger"
import { BALANCE_LIMIT } from "@/core/limits"
import { parseRubles, parseShare, type AmountStep } from "@/core/money"
import type { PlanRow } from "@/core/settle"

/** Either an amount in kopecks or a message for the person. */
type FieldValue = { amount: number; error?: never } | { amount: null; error: string }

/** Runs a core function and turns its refusal into a message. */
export function attempt<T>(
  run: () => T,
  context: ErrorContext
): { value: T } | { error: string } {
  try {
    return { value: run() }
  } catch (error) {
    if (error instanceof CoreError) return { error: describeError(error.code, context) }
    throw error
  }
}

/** Shape in which forms receive an amount. */
const fieldValue = (result: { value: number } | { error: string }): FieldValue =>
  "value" in result ? { amount: result.value } : { amount: null, error: result.error }

/** Reads the amount of an expense. */
export function readAmount(text: string, step: AmountStep, max?: number): FieldValue {
  return fieldValue(attempt(() => parseRubles(text, step, max), { step }))
}

/** Reads the amount of a transfer: a row of the plan may be larger than the usual cap. */
export function readTransferAmount(
  text: string,
  plan: readonly PlanRow[],
  sides: Pick<PlanRow, "from" | "to">,
  step: AmountStep
): FieldValue {
  const read = () => {
    const amount = parseRubles(text, step, BALANCE_LIMIT)
    assertTransferAmount(plan, { from: sides.from, to: sides.to, amount }, step)
    return amount
  }
  return fieldValue(attempt(read, { step, orPlan: true }))
}

/** Reads a share of the manual split: an empty field is zero. */
export function readShare(text: string, step: AmountStep): FieldValue {
  return fieldValue(attempt(() => parseShare(text, step), { step }))
}
