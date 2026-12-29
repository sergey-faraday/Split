/**
 * Sessions: a random token in an HttpOnly cookie, its SHA-256 in the database.
 *
 * @module server/auth/session
 */

import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { and, eq, gt, lt } from "drizzle-orm"
import { cookies } from "next/headers"
import { cache } from "react"
import { SESSION_TTL_DAYS } from "@/core/limits"
import { db } from "@/server/db/client"
import { sessions, users } from "@/server/db/schema"
import { isHttps } from "@/server/env"

/** The signed-in person. The id stays on the server. */
export interface CurrentUser {
  id: string
  name: string
}

/** The signed-in person together with the mark that pages give to their forms. */
export interface Reader extends CurrentUser {
  /** Stands for the person in the browser: always the same for them, says nothing about the id. */
  mark: string
}

/** The `__Host-` prefix binds the cookie to one host, but browsers accept it only with HTTPS. */
const cookieName = (name: string) => (isHttps() ? `__Host-${name}` : name)

/** Attributes shared by all cookies of the site. */
const cookieOptions = () =>
  ({ httpOnly: true, secure: isHttps(), sameSite: "lax", path: "/" }) as const

const SESSION = "session"
const DAY_MS = 86_400_000

const sha256 = (token: string) => createHash("sha256").update(token).digest("hex")

/** The mark belongs to the person, not to the session: signing in again keeps an open draft. */
const markOf = (userId: string) => sha256(`viewer:${userId}`).slice(0, 32)

/** Reads a cookie by its name without the prefix. */
export async function readCookie(name: string): Promise<string | undefined> {
  return (await cookies()).get(cookieName(name))?.value
}

/** Sets a cookie by its name without the prefix. Works only inside a server action. */
export async function writeCookie(name: string, value: string, maxAge: number) {
  ;(await cookies()).set(cookieName(name), value, { ...cookieOptions(), maxAge })
}

/** Deletes a cookie by its name without the prefix. Works only inside a server action. */
export async function clearCookie(name: string) {
  ;(await cookies()).set(cookieName(name), "", { ...cookieOptions(), maxAge: 0 })
}

/** Starts a session for a user and sets the cookie. Expired sessions are cleaned up on the way. */
export async function startSession(userId: string): Promise<void> {
  await endSession()
  const token = randomBytes(32).toString("base64url")
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * DAY_MS)
  await db()
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), lt(sessions.expiresAt, new Date())))
  await db()
    .insert(sessions)
    .values({ tokenHash: sha256(token), userId, expiresAt })
  await writeCookie(SESSION, token, (SESSION_TTL_DAYS * DAY_MS) / 1000)
}

/** Ends the current session on the server and removes the cookie. */
export async function endSession(): Promise<void> {
  const token = await readCookie(SESSION)
  if (!token) return
  await db()
    .delete(sessions)
    .where(eq(sessions.tokenHash, sha256(token)))
  await clearCookie(SESSION)
}

/** Returns the signed-in person or `null`. The result is shared within one request. */
export const getUser = cache(async (): Promise<Reader | null> => {
  const token = await readCookie(SESSION)
  if (!token) return null
  const [user] = await db()
    .select({ id: users.id, name: users.name })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.tokenHash, sha256(token)), gt(sessions.expiresAt, new Date())))
  return user ? { ...user, mark: markOf(user.id) } : null
})
