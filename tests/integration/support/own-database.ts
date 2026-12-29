/**
 * Gives every test file a database of its own. Files run in parallel, and some of them delete demo
 * data or try to truncate the journal: in a common database they would lock each other.
 */
import { randomBytes } from "node:crypto"
import { copyDatabase } from "../../support/database"

const template = process.env.TEST_DATABASE_TEMPLATE!
process.env.DATABASE_URL = await copyDatabase(
  template,
  `${template}_${randomBytes(4).toString("hex")}`
)
