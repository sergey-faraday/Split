/**
 * Error codes of the calculation core.
 *
 * The core never produces text for people: it throws a {@link CoreError} with a stable code and
 * `src/contract/errors.ts` turns the code into a Russian message.
 *
 * @module core/errors
 */

/** Every reason why the core can refuse an input or an operation. */
export type CoreErrorCode =
  | "type"
  | "empty"
  | "too_long"
  | "format"
  | "negative"
  | "negative_share"
  | "non_positive"
  | "precision"
  | "kopecks_not_allowed"
  | "too_large"
  | "too_small"
  | "no_participants"
  | "duplicate_participant"
  | "shares_mismatch"
  | "balance_limit"
  | "too_many_balances"

/** A refusal with a machine-readable {@link CoreErrorCode}. */
export class CoreError extends Error {
  /** Stable code that the contract layer maps to a message. */
  readonly code: CoreErrorCode

  /** @param code - Reason of the refusal. */
  constructor(code: CoreErrorCode) {
    super(code)
    this.name = "CoreError"
    this.code = code
  }
}
