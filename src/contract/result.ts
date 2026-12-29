/**
 * Envelope of every server action.
 *
 * An action either returns {@link ActionResult} or ends the request in one of two ways:
 * `redirect()` to the sign-in page for anonymous users, `notFound()` when access is refused.
 *
 * @module contract/result
 */

import type { PlanRow } from "@/core/settle"
import type { MemberNo } from "@/core/split"
import type { ErrorCode } from "./errors"

/** A transfer that somebody marked while the form was open. */
export interface DuplicateTransfer {
  id: string
  amount: number
  /** Who marked it. */
  author: MemberNo
  createdAt: string
}

/** A refusal. Nothing has been saved. */
export interface ActionError {
  /** Stable code for programs and tests. */
  code: ErrorCode
  /** Message for the person, in Russian. */
  message: string
  /** Messages by field path, for example `{ amount: "Введите сумму" }`. */
  fields?: Record<string, string>
  /** Only for `plan_changed`: the plan at the moment of the refusal. */
  plan?: PlanRow[]
  /** Only for `possible_duplicate`: the mark that looks the same. */
  duplicate?: DuplicateTransfer
}

/** Result of a server action. */
export type ActionResult<T = null> =
  { ok: true; data: T } | { ok: false; error: ActionError }

/**
 * Signature that every action exposes to the browser.
 *
 * `viewer` is the mark of the person who sees the form, `useAction` sends it by itself. When
 * somebody else is signed in by now, the answer is `session_changed`.
 */
export type Action<Input, Output = null> = (
  input: Input,
  viewer?: string | null
) => Promise<ActionResult<Output>>
