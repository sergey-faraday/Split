"use server"
/**
 * Actions of the invite link.
 *
 * @module server/actions/invites
 */

import { redirect, RedirectType } from "next/navigation"
import { inviteSchema, openInviteSchema, reissueInviteSchema } from "@/contract/schemas"
import { JOINS_PER_USER } from "@/core/limits"
import { paths } from "@/lib/paths"
import {
  dropInviteToken,
  keepInviteToken,
  readInviteToken,
} from "@/server/auth/invite-cookie"
import { getUser } from "@/server/auth/session"
import { limitCreation } from "@/server/auth/throttle"
import { describeInvite, joinGroup, reissueInvite as reissue } from "@/server/dal/invites"
import { groupAction, publicAction, userAction } from "./factory"

/**
 * Moves the token from the address of the page into a cookie and names the invite, so that the
 * tab knows which one it shows. A member of the group goes straight to it: there is nothing to
 * decide, so nothing is remembered.
 */
export const openInvite = publicAction({
  schema: openInviteSchema,
  run: async ({ token }) => {
    const user = await getUser()
    const { id, memberOf } = await describeInvite(token, user?.id ?? null)
    if (!memberOf) await keepInviteToken(token)
    else if ((await readInviteToken()) === token) await dropInviteToken()
    return { invite: id, memberOf }
  },
  done: ({ memberOf }) => {
    if (memberOf) redirect(paths.group(memberOf), RedirectType.replace)
  },
})

/** Forgets the invite shown on the page: the "Not now" button. */
export const dismissInvite = publicAction({
  schema: inviteSchema,
  run: async ({ invite }) => {
    const token = await readInviteToken()
    // Another tab may have opened a different invite: that one stays.
    if (token && (await describeInvite(token, null)).id === invite)
      await dropInviteToken()
    return null
  },
  done: () => redirect(paths.groups),
})

/** Joins the group of the invite shown on the page. */
export const join = userAction({
  schema: inviteSchema,
  run: async (user, { invite }) => {
    await limitCreation(`join:${user.id}`, JOINS_PER_USER)
    return joinGroup(user, await readInviteToken(), invite)
  },
  done: async (groupId) => {
    await dropInviteToken()
    redirect(paths.group(groupId))
  },
})

/** Replaces the invite link of a group. Only for its creator. */
export const reissueInvite = groupAction({
  schema: reissueInviteSchema,
  run: async (ctx, { previous }) => {
    await reissue(ctx, previous)
    return null
  },
})
