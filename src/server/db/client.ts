/**
 * PostgreSQL connection pool. Only `src/server/dal` and `src/server/auth` may import this module
 * (enforced by ESLint): everything else goes through the data layer and its access check.
 *
 * @module server/db/client
 */

import "server-only"
import { attachDatabasePool } from "@vercel/functions"
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres"
import { Pool } from "pg"
import { env } from "@/server/env"
import * as schema from "./schema"

/** Database handle, also used as the type of a transaction. */
export type Db = Pick<
  NodePgDatabase<typeof schema>,
  "select" | "insert" | "update" | "delete" | "execute"
>

/** Hot reload in development re-evaluates modules, so the pool is kept on `globalThis`. */
const holder = globalThis as { sochtemsyaDb?: NodePgDatabase<typeof schema> }

/** Creates the pool. */
function createPool(): Pool {
  const { DATABASE_URL, DATABASE_CA } = env()
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ...(DATABASE_CA && { ssl: { ca: DATABASE_CA } }),
    max: 10,
    connectionTimeoutMillis: 5_000,
    // A stuck transaction must not hold the lock of a group forever.
    statement_timeout: 10_000,
    idle_in_transaction_session_timeout: 10_000,
  })
  // An idle connection dies when the database restarts. The pool replaces it by itself, but
  // without a listener the error would be an uncaught exception.
  pool.on("error", ({ message }) => console.error(`Idle connection lost: ${message}`))
  // Vercel freezes an idle function: its connections are closed first. Elsewhere it does nothing.
  attachDatabasePool(pool)
  return pool
}

/** Returns the shared database handle, creating the pool on first use. */
export function db(): NodePgDatabase<typeof schema> {
  holder.sochtemsyaDb ??= drizzle(createPool(), { schema })
  return holder.sochtemsyaDb
}
