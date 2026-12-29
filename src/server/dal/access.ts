/**
 * The only gate to group data.
 *
 * {@link GroupCtx} is a pass: the functions of the data layer that touch a group require it, and
 * only {@link readGroup} and {@link mutateGroup} create it, after checking the membership. A
 * forgotten check is therefore a compile error.
 *
 * @module server/dal/access
 */

import "server-only"
import { and, eq, sql } from "drizzle-orm"
import type { AmountStep } from "@/core/money"
import type { MemberNo } from "@/core/split"
import { db, type Db } from "@/server/db/client"
import { groups, memberships } from "@/server/db/schema"
import { AccessDenied } from "./refusal"

declare const pass: unique symbol

/** Proof that the current user is a member of the group, bound to one transaction. */
export interface GroupCtx {
  readonly [pass]: true
  readonly tx: Db
  readonly groupId: string
  readonly groupName: string
  readonly step: AmountStep
  /** Join number of the current user. Every record they create is signed with it. */
  readonly me: MemberNo
  readonly isCreator: boolean
}

const UUID_RE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/** Tells whether a value can be an id at all, so a random string never reaches the database. */
function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value)
}

/** Checks the membership and builds the pass. With `lock`, the group row is locked first. */
async function enter(
  tx: Db,
  userId: string,
  groupId: string,
  lock: boolean
): Promise<GroupCtx> {
  const query = tx
    .select({
      groupName: groups.name,
      step: groups.amountStep,
      me: memberships.memberNo,
      isCreator: memberships.isCreator,
    })
    .from(groups)
    .innerJoin(
      memberships,
      and(eq(memberships.groupId, groups.id), eq(memberships.userId, userId))
    )
    .where(eq(groups.id, groupId))
  const [row] = await (lock ? query.for("update", { of: groups }) : query)
  if (!row) throw new AccessDenied()
  return { ...row, step: row.step as AmountStep, tx, groupId } as GroupCtx
}

/**
 * Reads group data in one consistent snapshot.
 *
 * @throws {AccessDenied} When the user is not a member or the group does not exist.
 */
export async function readGroup<T>(
  userId: string,
  groupId: string,
  read: (ctx: GroupCtx) => Promise<T>
): Promise<T> {
  if (!isUuid(groupId)) throw new AccessDenied()
  return db().transaction(async (tx) => read(await enter(tx, userId, groupId, false)), {
    isolationLevel: "repeatable read",
    accessMode: "read only",
  })
}

/**
 * Changes group data. All writes of one group run one after another under its lock, so checks
 * against the current plan, quotas and balances cannot race.
 *
 * @throws {AccessDenied} When the user is not a member or the group does not exist.
 */
export async function mutateGroup<T>(
  userId: string,
  groupId: string,
  write: (ctx: GroupCtx) => Promise<T>
): Promise<T> {
  if (!isUuid(groupId)) throw new AccessDenied()
  return db().transaction(async (tx) => write(await enter(tx, userId, groupId, true)))
}

/** Locks a group for a person who is not a member yet. Used only when joining by invite. */
export async function lockGroup(tx: Db, groupId: string): Promise<void> {
  await tx.execute(
    sql`select 1 from ${groups} where ${groups.id} = ${groupId} for update`
  )
}
