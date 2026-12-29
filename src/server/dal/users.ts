/**
 * Accounts: registration and sign-in by e-mail and password.
 *
 * @module server/dal/users
 */

import "server-only"
import { eq } from "drizzle-orm"
import { hashPassword, verifyPassword } from "@/server/auth/password"
import type { CurrentUser } from "@/server/auth/session"
import { forgetAttempt, takeAttempt } from "@/server/auth/throttle"
import { db } from "@/server/db/client"
import { users } from "@/server/db/schema"
import { Refusal } from "./refusal"

/** Creates an account. */
export async function registerUser(input: {
  name: string
  email: string
  password: string
}): Promise<CurrentUser> {
  const [user] = await db()
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    })
    .onConflictDoNothing()
    .returning({ id: users.id, name: users.name })
  if (!user) throw new Refusal("email_taken", { field: "email" })
  return user
}

/**
 * Checks an e-mail and a password.
 *
 * The attempt is counted before the check, so a hundred parallel guesses get no more tries than
 * a hundred in a row. A right password takes its attempt back. While the pause lasts even the
 * right password is refused, otherwise the pause would tell an attacker that the guess was
 * correct.
 *
 * @param ip - Address of the client, used only for counting attempts.
 */
export async function authenticate(
  input: { email: string; password: string },
  ip: string
): Promise<CurrentUser> {
  const minutes = await takeAttempt(input.email, ip)
  if (minutes > 0) throw new Refusal("too_many_attempts", { context: { minutes } })
  const [user] = await db().select().from(users).where(eq(users.email, input.email))
  if (!(await verifyPassword(user?.passwordHash, input.password))) {
    throw new Refusal("bad_credentials")
  }
  await forgetAttempt(input.email, ip)
  return { id: user!.id, name: user!.name }
}
