/**
 * Password hashing: Argon2id with the parameters recommended by OWASP.
 *
 * @module server/auth/password
 */

import "server-only"
import { hash, verify } from "@node-rs/argon2"

/** 19 MiB of memory, two passes, one lane. Argon2id is the default algorithm of the package. */
const OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 } as const

/**
 * Normalises a password before hashing: "й" may arrive as one or as two code points depending on
 * the keyboard and the operating system.
 */
const normalize = (password: string) => password.normalize("NFC")

/** Hashes a password with a random salt. */
export function hashPassword(password: string): Promise<string> {
  return hash(normalize(password), OPTIONS)
}

/** Hash of a random string, verified when the account does not exist. */
let decoy: Promise<string> | undefined

/**
 * Checks a password.
 *
 * @param storedHash - `undefined` when there is no such account. The work is done anyway, so the
 *   response time does not tell whether the e-mail is registered.
 */
export async function verifyPassword(
  storedHash: string | undefined,
  password: string
): Promise<boolean> {
  decoy ??= hashPassword(crypto.randomUUID())
  const matches = await verify(storedHash ?? (await decoy), normalize(password))
  return storedHash !== undefined && matches
}
