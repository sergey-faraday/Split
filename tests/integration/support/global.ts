/**
 * Prepares one migrated database for the whole integration run. Every test file works in a copy of
 * it, see `own-database.ts`; at the end all of them are dropped. The name is new every time, so two
 * runs at once (two checkouts, a person and an agent) do not meet.
 */
import { randomBytes } from "node:crypto"
import { dropDatabase, resetDatabase } from "../../support/database"

export default async function setup() {
  const name = `sochtemsya_test_${randomBytes(4).toString("hex")}`
  await resetDatabase(name)
  process.env.TEST_DATABASE_TEMPLATE = name
  process.env.APP_URL = "http://localhost:3000"
  return () => dropDatabase(name)
}
