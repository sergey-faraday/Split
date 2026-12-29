/**
 * Invite links and joining a group.
 *
 * The token travels in the fragment of the link, so it never reaches server logs. Until a person
 * joins they learn only whether the invite works: no name, creator or size of the group.
 *
 * @module server/dal/invites
 */

import "server-only"
import { randomBytes } from "node:crypto"
import { and, count, eq, isNull, sql } from "drizzle-orm"
import type { InviteStatus, InviteView } from "@/contract/views"
import { INVITE_MAX_JOINS, INVITE_TTL_DAYS, MAX_MEMBERS } from "@/core/limits"
import type { CurrentUser } from "@/server/auth/session"
import { db, type Db } from "@/server/db/client"
import { invites, memberships } from "@/server/db/schema"
import { env } from "@/server/env"
import { lockGroup, type GroupCtx } from "./access"
import { AccessDenied, Refusal } from "./refusal"

/** Inserts a fresh link. The previous one must be revoked first. */
export async function insertInvite(tx: Db, groupId: string): Promise<void> {
  await tx.insert(invites).values({
    groupId,
    token: randomBytes(32).toString("base64url"),
    expiresAt: new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000),
    maxJoins: INVITE_MAX_JOINS,
  })
}

/** Returns the link of the group for its members page. Every member may copy it. */
export async function loadInvite(
  ctx: GroupCtx,
  memberCount: number
): Promise<InviteView> {
  if (memberCount >= MAX_MEMBERS) return { status: "group_full" }
  const [row] = await ctx.tx
    .select()
    .from(invites)
    .where(and(eq(invites.groupId, ctx.groupId), isNull(invites.revokedAt)))
  if (!row) throw new Error(`Group ${ctx.groupId} has no invite`)
  const facts = {
    id: row.id,
    expiresAt: row.expiresAt.toISOString(),
    joins: row.joins,
    maxJoins: row.maxJoins,
  }
  if (row.joins >= row.maxJoins) return { status: "used_up", ...facts }
  if (row.expiresAt.getTime() <= Date.now()) return { status: "expired", ...facts }
  return { status: "active", url: `${env().APP_URL}/join#${row.token}`, ...facts }
}

/**
 * Replaces the link. Only the creator of the group may do it.
 *
 * @param previous - Link that the creator saw. When it is replaced already, the request is a
 *   repeated one: the new link has probably been sent to friends and must survive.
 */
export async function reissueInvite(ctx: GroupCtx, previous: string): Promise<void> {
  if (!ctx.isCreator) throw new AccessDenied()
  const revoked = await ctx.tx
    .update(invites)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(invites.id, previous),
        eq(invites.groupId, ctx.groupId),
        isNull(invites.revokedAt)
      )
    )
    .returning({ id: invites.id })
  if (revoked.length > 0) await insertInvite(ctx.tx, ctx.groupId)
}

/** Looks an invite up and evaluates it. */
async function inspect(tx: Db, token: string) {
  const [invite] = await tx.select().from(invites).where(eq(invites.token, token))
  if (!invite) return null
  const [members] = await tx
    .select({ total: count() })
    .from(memberships)
    .where(eq(memberships.groupId, invite.groupId))
  const alive =
    !invite.revokedAt &&
    invite.expiresAt.getTime() > Date.now() &&
    invite.joins < invite.maxJoins
  const status: InviteStatus = !alive
    ? "invalid"
    : members!.total >= MAX_MEMBERS
      ? "full"
      : "valid"
  return { groupId: invite.groupId, id: invite.id, status, members: members!.total }
}

/** Finds the join number of a user in a group. */
async function membershipOf(tx: Db, groupId: string, userId: string) {
  const [row] = await tx
    .select({ no: memberships.memberNo })
    .from(memberships)
    .where(and(eq(memberships.groupId, groupId), eq(memberships.userId, userId)))
  return row
}

/** Finds the group of an invite, but only for its member. */
async function groupJoinedBy(tx: Db, inviteId: string, userId: string) {
  const [row] = await tx
    .select({ groupId: invites.groupId })
    .from(invites)
    .innerJoin(memberships, eq(memberships.groupId, invites.groupId))
    .where(and(eq(invites.id, inviteId), eq(memberships.userId, userId)))
  return row?.groupId
}

/**
 * Describes an invite to the person who opened it.
 *
 * @param userId - `null` for an anonymous visitor.
 * @returns `memberOf` is filled only when the visitor already belongs to the group.
 */
export async function describeInvite(
  token: string,
  userId: string | null
): Promise<{ id: string | null; status: InviteStatus; memberOf: string | null }> {
  const invite = await inspect(db(), token)
  if (!invite) return { id: null, status: "invalid", memberOf: null }
  const isMember = userId && (await membershipOf(db(), invite.groupId, userId))
  const memberOf = isMember ? invite.groupId : null
  return { id: invite.id, status: invite.status, memberOf }
}

/**
 * Adds a person to the group of the invite. A member who joins again changes nothing.
 *
 * @param token - Invite remembered by the browser, one for all tabs. Absent when another tab has
 *   already joined or answered "not now": then only a member is shown the way.
 * @param expected - Id of the invite shown on the page where the button was pressed.
 * @returns Id of the group.
 */
export async function joinGroup(
  user: CurrentUser,
  token: string | undefined,
  expected: string
): Promise<string> {
  return db().transaction(async (tx) => {
    if (!token) {
      const joined = await groupJoinedBy(tx, expected, user.id)
      if (!joined) throw new Refusal("invite_missing")
      return joined
    }
    const found = await inspect(tx, token)
    if (found?.id !== expected) throw new Refusal("invite_changed")
    await lockGroup(tx, found.groupId)
    if (await membershipOf(tx, found.groupId, user.id)) return found.groupId

    // Read again under the lock: the last seat may have been taken a moment ago.
    const invite = await inspect(tx, token)
    if (!invite || invite.status === "invalid") throw new Refusal("invite_invalid")
    if (invite.status === "full") throw new Refusal("group_full")
    await tx.insert(memberships).values({
      groupId: invite.groupId,
      memberNo: invite.members + 1,
      userId: user.id,
      name: user.name,
      isCreator: false,
    })
    await tx
      .update(invites)
      .set({ joins: sql`${invites.joins} + 1` })
      .where(eq(invites.id, invite.id))
    return invite.groupId
  })
}
