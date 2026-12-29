/**
 * Money as integer kopecks: parsing user input and validating amounts.
 *
 * Every group has an amount step: 1 kopeck when the group counts kopecks, 100 kopecks when it
 * does not. Any amount of a group (expense, share, transfer) is a multiple of that step, so the
 * rest of the core works the same way in both modes. Formatting for display lives in
 * `src/lib/format.ts`.
 *
 * @module core/money
 */

import { CoreError } from "./errors"
import { MAX_AMOUNT, MAX_AMOUNT_INPUT_LENGTH } from "./limits"

/** Amount step of a group in kopecks: 1 (with kopecks) or 100 (whole roubles only). */
export type AmountStep = 1 | 100

/** Step of a group that counts kopecks. */
export const STEP_KOPECK: AmountStep = 1

/** Step of a group with whole-rouble amounts. This is the default of the "new group" form. */
export const STEP_ROUBLE: AmountStep = 100

/**
 * Characters trimmed from both ends of the input: space, tab, NBSP and narrow NBSP. The set is
 * explicit because `String.prototype.trim` also removes line breaks and exotic spaces.
 */
const EDGE_CHARS = " \t\u00a0\u202f"

/** Digits, optionally grouped by three with spaces, then an optional 1-2 digit fraction. */
const AMOUNT_RE = /^([0-9]+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3})+)(?:[.,]([0-9]{1,2}))?$/

/** A number that would be valid if it did not have three or more fraction digits. */
const TOO_PRECISE_RE = /^[0-9 \u00a0\u202f]+[.,][0-9]{3,}$/

/** Longest integer part that still converts to an exact `number` after ×100. */
const MAX_EXACT_DIGITS = 12

/**
 * Checks that a value is a positive whole number of kopecks.
 *
 * @throws {CoreError} `type` or `non_positive`.
 */
export function assertPositive(amount: number): void {
  if (!Number.isSafeInteger(amount)) throw new CoreError("type")
  if (amount <= 0) throw new CoreError("non_positive")
}

/**
 * Checks that an amount fits the step of the group.
 *
 * @throws {CoreError} `kopecks_not_allowed`.
 */
export function assertMultiple(amount: number, step: AmountStep): void {
  if (amount % step !== 0) throw new CoreError("kopecks_not_allowed")
}

/**
 * Full validation of an amount. The order of refusals is part of the contract: type, sign, step,
 * upper bound.
 *
 * @param max - Upper bound. Only a transfer that may match the plan passes a larger one.
 * @throws {CoreError} `type`, `non_positive`, `kopecks_not_allowed` or `too_large`.
 */
export function assertAmount(amount: number, step: AmountStep, max = MAX_AMOUNT): void {
  assertPositive(amount)
  assertMultiple(amount, step)
  if (amount > max) throw new CoreError("too_large")
}

/** Removes the characters of {@link EDGE_CHARS} from both ends of a string. */
function trimEdges(text: string): string {
  let start = 0
  let end = text.length
  while (start < end && EDGE_CHARS.includes(text[start]!)) start++
  while (end > start && EDGE_CHARS.includes(text[end - 1]!)) end--
  return text.slice(start, end)
}

/**
 * Strictly parses an amount typed by a person into kopecks without floating-point arithmetic.
 *
 * Accepts `1500`, `1 500`, `1500,5`, `1500.50`. In a group without kopecks `1 500,00` is
 * accepted and `1500,50` is refused. Nothing is rounded silently.
 *
 * @param text - Raw field value.
 * @param step - Amount step of the group.
 * @param max - Upper bound, see {@link assertAmount}.
 * @returns Positive integer in kopecks, a multiple of `step`, at most `max`.
 * @throws {CoreError} With the code that explains the refusal.
 */
export function parseRubles(text: string, step: AmountStep, max = MAX_AMOUNT): number {
  if (typeof text !== "string") throw new CoreError("type")
  const value = trimEdges(text)
  if (value === "") throw new CoreError("empty")
  if ([...value].length > MAX_AMOUNT_INPUT_LENGTH) throw new CoreError("too_long")

  const match = AMOUNT_RE.exec(value)
  if (!match) {
    if (/^[-\u2212\u2013\u2014]/.test(value)) throw new CoreError("negative")
    if (TOO_PRECISE_RE.test(value)) {
      throw new CoreError(step === STEP_KOPECK ? "precision" : "kopecks_not_allowed")
    }
    throw new CoreError("format")
  }

  const digits = match[1]!.replace(/[ \u00a0\u202f]/g, "").replace(/^0+(?=[0-9])/, "")
  const fraction = Number((match[2] ?? "").padEnd(2, "0"))
  if (digits.length > MAX_EXACT_DIGITS) {
    // Refuse before the conversion could lose precision, keeping the order of checks.
    assertMultiple(fraction, step)
    throw new CoreError("too_large")
  }
  const amount = Number(digits) * 100 + fraction
  assertAmount(amount, step, max)
  return amount
}

/**
 * Parses a share of the manual split. An empty field and a zero both mean "not taking part".
 *
 * @throws {CoreError} The same codes as {@link parseRubles}, except `empty`.
 */
export function parseShare(text: string, step: AmountStep): number {
  if (trimEdges(text) === "") return 0
  try {
    return parseRubles(text, step)
  } catch (error) {
    if (error instanceof CoreError && error.code === "non_positive") return 0
    throw error
  }
}
