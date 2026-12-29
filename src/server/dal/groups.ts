/**
 * Creating groups and listing them.
 *
 * @module server/dal/groups
 */

import "server-only"
import { and, eq, sql } from "drizzle-orm"
import type { z } from "zod"
import type { createGroupSchema } from "@/contract/schemas"
import type { GroupListItem } from "@/contract/views"
import { STEP_KOPECK, STEP_ROUBLE, type AmountStep } from "@/core/money"
import type { CurrentUser } from "@/server/auth/session"
import { db, type Db } from "@/server/db/client"
import { groups, memberships } from "@/server/db/schema"
import { insertInvite } from "./invites"
import { Refusal } from "./refusal"

const stepOf = (input: { countKopecks: boolean }): AmountStep =>
  input.countKopecks ? STEP_KOPECK : STEP_ROUBLE

type GroupInput = z.output<typeof createGroupSchema>

/**
 * Finds the group that an earlier request with the same form key has created. The same key with
 * other data, or from another person, is refused.
 *
 * @returns Id of the group, or `null` when the key is new.
 */
async function findCreated(
  tx: Db,
  user: CurrentUser,
  input: GroupInput
): Promise<string | null> {
  const [taken] = await tx
    .select({
      id: groups.id,
      name: groups.name,
      step: groups.amountStep,
      isCreator: memberships.isCreator,
    })
    .from(groups)
    .leftJoin(
      memberships,
      and(eq(memberships.groupId, groups.id), eq(memberships.userId, user.id))
    )
    .where(eq(groups.id, input.key))
  if (!taken) return null
  const same =
    taken.isCreator && taken.name === input.name && taken.step === stepOf(input)
  if (!same) throw new Refusal("key_reused")
  return taken.id
}

/**
 * Creates a group with its creator as member 1 and with a working invite link.
 *
 * The form key is the id of the group. Requests of one person run one after another, so of equal
 * requests at once the first creates the group and the others find it.
 *
 * @param beforeCreate - Runs in the same transaction, only when a new group is really needed.
 * @returns Id of the group.
 */
export async function createGroup(
  user: CurrentUser,
  input: GroupInput,
  beforeCreate?: (tx: Db) => Promise<void>
): Promise<string> {
  return db().transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`create-group:${user.id}`}, 0))`
    )
    const existing = await findCreated(tx, user, input)
    if (existing) return existing
    await beforeCreate?.(tx)
    const [group] = await tx
      .insert(groups)
      .values({ id: input.key, name: input.name, amountStep: stepOf(input) })
      .onConflictDoNothing()
      .returning({ id: groups.id })
    // Another person has taken the same key in this very moment.
    if (!group) throw new Refusal("key_reused")
    await tx.insert(memberships).values({
      groupId: group.id,
      memberNo: 1,
      userId: user.id,
      name: user.name,
      isCreator: true,
    })
    await insertInvite(tx, group.id)
    return group.id
  })
}

/**
 * Lists the groups of a user with their own balance in each one, the latest joined first.
 *
 * The balance is summed up in SQL to avoid loading every journal. The integration tests compare
 * it with the core.
 */
export async function listGroups(userId: string): Promise<GroupListItem[]> {
  const { rows } = await db().execute<{
    id: string
    name: string
    step: number
    members: number
    balance: string
  }>(sql`
    select g.id, g.name, g.amount_step as step,
      (select count(*)::int from memberships c where c.group_id = g.id) as members,
      coalesce((select sum(e.amount) from expenses e
        where e.group_id = g.id and e.payer_no = m.member_no
          and not exists (select 1 from expense_voids v where v.expense_id = e.id)), 0)
      - coalesce((select sum(s.amount) from expense_shares s
        where s.group_id = g.id and s.member_no = m.member_no
          and not exists (select 1 from expense_voids v where v.expense_id = s.expense_id)), 0)
      + coalesce((select sum(case when t.from_no = m.member_no then t.amount else -t.amount end)
        from transfers t
        where t.group_id = g.id and m.member_no in (t.from_no, t.to_no)
          and not exists (select 1 from transfer_voids v where v.transfer_id = t.id)), 0)
      as balance
    from memberships m join groups g on g.id = m.group_id
    where m.user_id = ${userId}
    order by m.joined_at desc, g.id
  `)
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    step: row.step as AmountStep,
    members: row.members,
    balance: Number(row.balance),
  }))
}
