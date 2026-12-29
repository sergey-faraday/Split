/**
 * Builds server actions. Every action of the product is created by one of three factories, so
 * protection cannot be forgotten: it is part of the construction.
 *
 * Order of checks: origin of the request, session, reader of the page, membership, input,
 * business rules.
 *
 * @module server/actions/factory
 */

import "server-only"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { ZodError, type z } from "zod"
import { describeError, type ErrorContext } from "@/contract/errors"
import type { ActionError, ActionResult } from "@/contract/result"
import { CoreError } from "@/core/errors"
import { isHttps, env } from "@/server/env"
import { requireUser } from "@/server/auth/require-user"
import { getUser, type CurrentUser, type Reader } from "@/server/auth/session"
import { mutateGroup, type GroupCtx } from "@/server/dal/access"
import { AccessDenied, Refusal } from "@/server/dal/refusal"

/**
 * Description of an action.
 *
 * @template Schema - Zod schema from `src/contract/schemas.ts`.
 * @template Data - What `run` returns and the browser receives.
 * @template Who - What the factory passes to `run`: nothing, a user or a group pass.
 */
interface Definition<Schema extends z.ZodType, Data, Who extends unknown[]> {
  schema: Schema
  /** The work itself. Throw {@link Refusal} to refuse, {@link AccessDenied} to answer 404. */
  run: (...args: [...Who, z.output<Schema>]) => Promise<Data>
  /** Runs after the transaction is committed. The place for cookies and `redirect()`. */
  done?: (data: Data) => Promise<void> | void
}

/** Description of an action for everybody. */
interface PublicDefinition<Schema extends z.ZodType, Data> extends Definition<
  Schema,
  Data,
  []
> {
  /** Refuse when somebody else has signed in since the page was opened. */
  sameReader?: boolean
}

/**
 * Next.js itself lets a request without `Origin` through. Here it must be present and match: on
 * the public site the whole origin, scheme included, locally the host of the request.
 */
async function isSameOrigin(): Promise<boolean> {
  const list = await headers()
  const origin = list.get("origin")
  if (isHttps()) return origin === new URL(env().APP_URL).origin
  const host = list.get("x-forwarded-host") ?? list.get("host")
  return origin !== null && host !== null && URL.parse(origin)?.host === host
}

/** Builds a refusal with a message for the person. */
function refuse(
  code: ActionError["code"],
  context?: ErrorContext,
  extra?: Partial<ActionError>
): { ok: false; error: ActionError } {
  return { ok: false, error: { code, message: describeError(code, context), ...extra } }
}

/** Collects the first message for every field of an invalid input. */
function describeIssues(error: ZodError) {
  const fields: Record<string, string> = {}
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message
  return refuse("validation", undefined, { fields })
}

/** Turns an exception into a refusal. Unknown exceptions go on and end as HTTP 500. */
function toRefusal(error: unknown, context: ErrorContext) {
  if (error instanceof AccessDenied) notFound()
  if (error instanceof ZodError) return describeIssues(error)
  if (error instanceof CoreError) return refuse(error.code, context)
  if (error instanceof Refusal) {
    const { field, plan, duplicate } = error.details
    const full = { ...context, ...error.details.context }
    const message = describeError(error.code, full)
    return refuse(error.code, full, {
      ...(field && { fields: { [field]: message } }),
      ...(plan && { plan }),
      ...(duplicate && { duplicate }),
    })
  }
  throw error
}

/** Common part: run the work, turn exceptions into refusals, refresh the pages. */
async function execute<Data>(
  work: (context: ErrorContext) => Promise<Data>,
  done?: (data: Data) => Promise<void> | void
): Promise<ActionResult<Data>> {
  if (!(await isSameOrigin())) return refuse("forbidden_origin")
  const context: ErrorContext = {}
  let data: Data
  try {
    data = await work(context)
  } catch (error) {
    return toRefusal(error, context)
  }
  revalidatePath("/", "layout")
  await done?.(data)
  return { ok: true, data }
}

/**
 * Returns the signed-in person, if the page was shown to them.
 *
 * @param viewer - Mark sent by the page. It is `undefined` only when the call does not come from
 *   a page: `useAction` always sends something.
 */
async function requireReader(viewer: string | null | undefined): Promise<Reader> {
  const user = await requireUser()
  if (viewer !== undefined && viewer !== user.mark) throw new Refusal("session_changed")
  return user
}

/** An action for everybody: registration, sign-in and sign-out, opening an invite. */
export function publicAction<Schema extends z.ZodType, Data>(
  definition: PublicDefinition<Schema, Data>
) {
  return async (
    input: z.input<Schema>,
    viewer?: string | null
  ): Promise<ActionResult<Data>> =>
    execute(async () => {
      if (definition.sameReader && (await getUser())) await requireReader(viewer)
      return definition.run(definition.schema.parse(input))
    }, definition.done)
}

/** An action for a signed-in user that does not touch an existing group. */
export function userAction<Schema extends z.ZodType, Data>(
  definition: Definition<Schema, Data, [CurrentUser]>
) {
  return async (
    input: z.input<Schema>,
    viewer?: string | null
  ): Promise<ActionResult<Data>> =>
    execute(async () => {
      const user = await requireReader(viewer)
      return definition.run(user, definition.schema.parse(input))
    }, definition.done)
}

/**
 * An action inside a group. Runs in one transaction under the lock of the group.
 *
 * The membership is checked before the fields: an outsider gets 404 for any input and cannot
 * tell a wrong amount from a missing group.
 */
export function groupAction<Schema extends z.ZodType<{ groupId: string }>, Data>(
  definition: Definition<Schema, Data, [GroupCtx]>
) {
  return async (
    input: z.input<Schema>,
    viewer?: string | null
  ): Promise<ActionResult<Data>> =>
    execute(async (context) => {
      const user = await requireReader(viewer)
      const groupId = String((input as { groupId?: unknown } | null)?.groupId)
      return mutateGroup(user.id, groupId, (ctx) => {
        context.step = ctx.step
        return definition.run(ctx, definition.schema.parse(input))
      })
    }, definition.done)
}
