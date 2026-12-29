/**
 * Creates empty databases for tests next to the development one, in the same local container.
 *
 * @module tests/support/database
 */
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Client, Pool, type QueryResultRow } from "pg"

const SERVER = "postgres://sochtemsya:local@127.0.0.1:54360"

/** Connection string of a test database. `TEST_DATABASE_SERVER` points to another server in CI. */
export function testDatabaseUrl(name: string): string {
  return `${process.env.TEST_DATABASE_SERVER ?? SERVER}/${name}`
}

/** Runs commands on the test server and returns the rows of the last one. Refuses a foreign database and a server far away. */
async function administer<T extends QueryResultRow>(
  name: string,
  commands: string[]
): Promise<T[]> {
  if (!/^sochtemsya_[a-z0-9_]+$/.test(name)) throw new Error(`Refusing to drop "${name}"`)
  const url = testDatabaseUrl("postgres")
  const { hostname } = new URL(url)
  if (!["127.0.0.1", "localhost", "[::1]"].includes(hostname) && !process.env.CI) {
    throw new Error(`Refusing to drop databases on "${hostname}": it is not this machine`)
  }
  const admin = new Client({ connectionString: url })
  await admin.connect().catch((error: unknown) => {
    throw new Error("Нет связи с PostgreSQL. Запустите базу: pnpm db:up", {
      cause: error,
    })
  })
  try {
    let rows: T[] = []
    for (const command of commands) ({ rows } = await admin.query<T>(command))
    return rows
  } finally {
    await admin.end()
  }
}

const drop = (name: string) => `drop database if exists ${name} with (force)`

/** Removes a test database with all its copies. */
export async function dropDatabase(name: string): Promise<void> {
  const copies = await administer<{ datname: string }>(name, [
    drop(name),
    `select datname from pg_database where starts_with(datname, '${name}_')`,
  ])
  for (const { datname } of copies) await administer(datname, [drop(datname)])
}

/** Copies a test database that nobody is connected to: faster than applying the migrations. */
export async function copyDatabase(from: string, to: string): Promise<string> {
  await administer(to, [`create database ${to} template ${from}`])
  return testDatabaseUrl(to)
}

/**
 * Drops the database, creates it again and applies all migrations. When a migration fails,
 * nothing is left behind.
 */
export async function resetDatabase(name: string): Promise<string> {
  await administer(name, [drop(name), `create database ${name}`])
  const url = testDatabaseUrl(name)
  const pool = new Pool({ connectionString: url })
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" })
  } catch (error) {
    await pool.end()
    await dropDatabase(name)
    throw error
  }
  await pool.end()
  return url
}
