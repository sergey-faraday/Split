/**
 * Two ways in which the data layer refuses a request.
 *
 * @module server/dal/refusal
 */

import "server-only"
import type { ErrorCode, ErrorContext } from "@/contract/errors"
import type { DuplicateTransfer } from "@/contract/result"
import type { PlanRow } from "@/core/settle"

/** A refusal that is explained to the person. The transaction is rolled back. */
export class Refusal extends Error {
  /**
   * @param code - Stable code from the contract.
   * @param details - Form field the message belongs to, values for the text, facts that let the
   *   form offer the next step.
   */
  constructor(
    readonly code: ErrorCode,
    readonly details: {
      field?: string
      context?: ErrorContext
      plan?: PlanRow[]
      duplicate?: DuplicateTransfer
    } = {}
  ) {
    super(code)
    this.name = "Refusal"
  }
}

/**
 * No access. The reason is deliberately lost: a missing group, somebody else's record and a
 * member without the right all end in the same HTTP 404.
 */
export class AccessDenied extends Error {
  constructor() {
    super("Access denied")
    this.name = "AccessDenied"
  }
}
