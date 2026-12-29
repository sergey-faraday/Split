/** Drizzle Kit: compares `src/server/db/schema.ts` with `drizzle/` and writes SQL migrations. */
import { defineConfig } from "drizzle-kit"

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
})
