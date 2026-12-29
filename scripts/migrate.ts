/**
 * Applies new migrations from `drizzle/` to the database in `DATABASE_URL`.
 *
 * Usage: `pnpm db:migrate`
 */
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Pool } from "pg"
import { loadEnv } from "./env"

loadEnv()
const { DATABASE_URL, DATABASE_CA } = process.env
const pool = new Pool({
  connectionString: DATABASE_URL,
  ...(DATABASE_CA && { ssl: { ca: DATABASE_CA } }),
})
await migrate(drizzle(pool), { migrationsFolder: "drizzle" })
await pool.end()
console.log("Миграции применены")
