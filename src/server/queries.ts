/**
 * What pages read. Every function checks the session and the membership itself and ends the
 * request with a redirect or with 404, so a page cannot forget to do it.
 *
 * @module server/queries
 */

import "server-only"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import type { GroupListItem, GroupView, InviteStatus, InviteView } from "@/contract/views"
import { readInviteToken } from "@/server/auth/invite-cookie"
import { requireUser } from "@/server/auth/require-user"
import { getUser, type Reader } from "@/server/auth/session"
import { readGroup } from "@/server/dal/access"
import { listGroups } from "@/server/dal/groups"
import { describeInvite, loadInvite } from "@/server/dal/invites"
import { loadGroup } from "@/server/dal/journal"
import { AccessDenied } from "@/server/dal/refusal"

export { requireUser }

/** A group page: the reader, the group with its journal, and the invite link. */
interface GroupPage {
  user: Reader
  group: GroupView
  invite: InviteView
}

/** Loads a group for a page. Shared by the metadata and the page within one request. */
export const getGroupPage = cache(async (groupId: string): Promise<GroupPage> => {
  const user = await requireUser()
  try {
    return await readGroup(user.id, groupId, async (ctx) => {
      const group = await loadGroup(ctx)
      return { user, group, invite: await loadInvite(ctx, group.members.length) }
    })
  } catch (error) {
    if (error instanceof AccessDenied) notFound()
    throw error
  }
})

/**
 * Title of a group page: "Балансы · Минск", the root layout adds the brand. Without a title of
 * its own the page is the overview. It is not in a layout: that would leave the 404 untitled.
 */
export async function groupMetadata(
  params: Promise<{ id: string }>,
  title?: string
): Promise<Metadata> {
  const { name } = (await getGroupPage((await params).id)).group
  return { title: title ? `${title} · ${name}` : name }
}

/** Loads the "My groups" page. */
export async function getGroupsPage(): Promise<{
  user: Reader
  groups: GroupListItem[]
}> {
  const user = await requireUser()
  return { user, groups: await listGroups(user.id) }
}

/** What the join page shows. */
export interface JoinPage {
  user: Reader | null
  /** `none`: no invite has been opened in this browser. */
  status: InviteStatus | "none"
  /** Id of the invite, `null` when it does not exist. */
  invite: string | null
  /** Group of the invite, if the reader is already in it. */
  memberOf: string | null
}

/**
 * State of the join page. A member is not redirected from here: a new token may be waiting in the
 * fragment of the address, which only the browser can see.
 */
export async function getJoinPage(): Promise<JoinPage> {
  const user = await getUser()
  const token = await readInviteToken()
  if (!token) return { user, status: "none", invite: null, memberOf: null }
  const { id, ...state } = await describeInvite(token, user?.id ?? null)
  return { user, invite: id, ...state }
}
