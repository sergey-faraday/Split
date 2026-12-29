/**
 * Counters that slow down password guessing and mass creation of accounts, groups and
 * memberships.
 *
 * Every counter is one row, changed by one atomic statement, so parallel requests cannot slip
 * past a limit together.
 *
 * @module server/auth/throttle
 */

import "server-only"
import { inArray, lt, sql } from "drizzle-orm"
import {
  CREATION_WINDOW_MINUTES,
  LOGIN_FAILURES_PER_ACCOUNT,
  LOGIN_FAILURES_PER_SOURCE,
  LOGIN_WINDOW_MINUTES,
  REGISTRATIONS_PER_NETWORK,
} from "@/core/limits"
import { Refusal } from "@/server/dal/refusal"
import { db, type Db } from "@/server/db/client"
import { rateLimits } from "@/server/db/schema"

const MINUTE_MS = 60_000

/** Reduces an address to its network: /24 for IPv4, /64 for IPv6. */
function networkOf(ip: string): string {
  const v4 = /(\d+\.\d+\.\d+)\.\d+$/.exec(ip)
  if (v4) return v4[1]!
  return ip.split(":").slice(0, 4).join(":")
}

/** Requests of a developer or a test on the same machine. A public site has a proxy in front. */
const isLocal = (ip: string) => /^(local|::1|(::ffff:)?127\.[\d.]+)$/.test(ip)

/**
 * Counts one more hit. A counter older than its window starts again.
 *
 * @returns Whole minutes to wait, or 0 when the hit is within the limit.
 */
async function take(
  key: string,
  limit: number,
  minutes: number,
  tx: Db = db()
): Promise<number> {
  const now = new Date()
  const oldest = new Date(now.getTime() - minutes * MINUTE_MS)
  const isOld = sql`${rateLimits.windowStart} <= ${oldest}`
  const [row] = await tx
    .insert(rateLimits)
    .values({ key, hits: 1, windowStart: now })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        hits: sql`case when ${isOld} then 1 else ${rateLimits.hits} + 1 end`,
        windowStart: sql`case when ${isOld} then ${now} else ${rateLimits.windowStart} end`,
      },
    })
    .returning()
  if (row!.hits <= limit) return 0
  const end = row!.windowStart.getTime() + minutes * MINUTE_MS
  return Math.max(Math.ceil((end - now.getTime()) / MINUTE_MS), 1)
}

/** Counter that stops a single source quickly without locking the owner out. */
const sourceKey = (email: string, ip: string) => `source:${email}:${networkOf(ip)}`

/** A much higher ceiling against guessing from many networks. */
const accountKey = (email: string) => `account:${email}`

/**
 * Counts an attempt to sign in before the password is checked.
 *
 * A source that is already paused does not touch the counter of the account, otherwise it could
 * lock the owner out.
 *
 * @returns Whole minutes to wait, or 0 when the attempt is allowed.
 */
export async function takeAttempt(email: string, ip: string): Promise<number> {
  return (
    (await take(sourceKey(email, ip), LOGIN_FAILURES_PER_SOURCE, LOGIN_WINDOW_MINUTES)) ||
    (await take(accountKey(email), LOGIN_FAILURES_PER_ACCOUNT, LOGIN_WINDOW_MINUTES))
  )
}

/** Takes back the attempt that turned out to be right: only failures count. */
export async function forgetAttempt(email: string, ip: string): Promise<void> {
  await db()
    .update(rateLimits)
    .set({ hits: sql`greatest(${rateLimits.hits} - 1, 0)` })
    .where(inArray(rateLimits.key, [sourceKey(email, ip), accountKey(email)]))
}

/**
 * Limits something that creates rows forever. Old counters are cleaned up on the way.
 *
 * @param tx - Transaction of the creation: what is rolled back is not counted.
 * @throws {Refusal} `too_many_requests`.
 */
export async function limitCreation(
  key: string,
  limit: number,
  tx: Db = db()
): Promise<void> {
  const oldest = new Date(Date.now() - CREATION_WINDOW_MINUTES * MINUTE_MS)
  // Counters that somebody else is cleaning up right now are skipped instead of waited for.
  const old = tx
    .select({ key: rateLimits.key })
    .from(rateLimits)
    .where(lt(rateLimits.windowStart, oldest))
    .for("update", { skipLocked: true })
  await tx.delete(rateLimits).where(inArray(rateLimits.key, old))
  const minutes = await take(key, limit, CREATION_WINDOW_MINUTES, tx)
  if (minutes > 0) throw new Refusal("too_many_requests", { context: { minutes } })
}

/** Limits new accounts from one network. */
export async function limitRegistrations(ip: string): Promise<void> {
  if (isLocal(ip)) return
  await limitCreation(`register:${networkOf(ip)}`, REGISTRATIONS_PER_NETWORK)
}
