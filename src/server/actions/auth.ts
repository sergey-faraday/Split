"use server"
/**
 * Actions of the account: registration, sign-in, sign-out.
 *
 * @module server/actions/auth
 */

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { loginSchema, logoutSchema, registerSchema } from "@/contract/schemas"
import { localPath, paths } from "@/lib/paths"
import { endSession, startSession, type CurrentUser } from "@/server/auth/session"
import { dropInviteToken, readInviteToken } from "@/server/auth/invite-cookie"
import { limitRegistrations } from "@/server/auth/throttle"
import { describeInvite } from "@/server/dal/invites"
import { authenticate, registerUser } from "@/server/dal/users"
import { publicAction } from "./factory"

/** Address of the client as seen by the nearest proxy, the only part it cannot forge. */
async function clientIp(): Promise<string> {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local"
}

/**
 * Starts a session and chooses the next page.
 *
 * The page that the person asked for comes first. An opened invite is next only when they came
 * from it or asked for nothing, so an old link never gets in the way. An invite that is of no use
 * any more is forgotten.
 */
async function enter({ user, next }: { user: CurrentUser; next: string | null }) {
  await startSession(user.id)
  const fromInvite = next?.startsWith(`${paths.join}?`)
  const token = await readInviteToken()
  if (!token || (next && !fromInvite)) redirect(next ?? paths.groups)
  const { id, status, memberOf } = await describeInvite(token, user.id)
  // Another tab has opened a different invite: the page will say so.
  if (next && next !== paths.joinInvite(id)) redirect(next)
  // The page explains what is wrong with an invite to those who came from it.
  if (!memberOf && (next || status === "valid")) redirect(next ?? paths.joinInvite(id))
  await dropInviteToken()
  redirect(memberOf ? paths.group(memberOf) : paths.groups)
}

/** Creates an account and signs in. */
export const register = publicAction({
  schema: registerSchema,
  run: async (input) => {
    await limitRegistrations(await clientIp())
    return { user: await registerUser(input), next: localPath(input.next) }
  },
  done: enter,
})

/** Signs in by e-mail and password. */
export const login = publicAction({
  schema: loginSchema,
  run: async (input) => ({
    user: await authenticate(input, await clientIp()),
    next: localPath(input.next),
  }),
  done: enter,
})

/**
 * Ends the session of the person the page was shown to. Somebody who is changing accounts on the
 * page of an invite comes back to that invite, and from other pages to a working one.
 */
export const logout = publicAction({
  schema: logoutSchema,
  sameReader: true,
  run: async (input) => {
    await endSession()
    return input?.invite ?? null
  },
  done: async (shown) => {
    if (shown) redirect(paths.joinInvite(shown))
    const token = await readInviteToken()
    const opened = token ? await describeInvite(token, null) : null
    redirect(opened?.status === "valid" ? paths.joinInvite(opened.id) : paths.home)
  },
})
