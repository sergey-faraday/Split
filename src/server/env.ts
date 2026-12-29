/**
 * Environment of the server, validated once on first use.
 *
 * Reading is lazy on purpose: `next build` runs with an empty environment, while a server with a
 * missing or malformed variable stops with a clear message instead of failing later.
 *
 * @module server/env
 */

import "server-only"
import { z } from "zod"

const envSchema = z.object({
  /** PostgreSQL connection string. */
  DATABASE_URL: z.url(),
  /** Certificate of the authority that has signed the database, PEM. Empty: a local database. */
  DATABASE_CA: z.string().optional(),
  /** Public address of the site without a trailing slash. */
  APP_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
})

let cached: z.infer<typeof envSchema> | undefined

/** Returns the validated environment. */
export function env(): z.infer<typeof envSchema> {
  if (cached) return cached
  const parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ")
    throw new Error(`Check environment variables: ${names}. See .env.example`)
  }
  return (cached = parsed.data)
}

/** True when the site is served over HTTPS, so cookies can carry the `Secure` flag. */
export function isHttps(): boolean {
  return env().APP_URL.startsWith("https://")
}
