/**
 * Gives every run a clean database and removes it at the end. The server connects to it with the
 * first request.
 */
import { dropDatabase, resetDatabase } from "../../support/database"
import { DATABASE } from "./server"

export default async function setup() {
  await resetDatabase(DATABASE)
  return () => dropDatabase(DATABASE)
}
