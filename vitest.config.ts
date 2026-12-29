/**
 * Vitest runs two projects:
 *
 * - `unit`: pure code (`src/core`, `src/lib`, `src/contract`), no database, fractions of a second;
 * - `integration`: server actions and the data layer against a real PostgreSQL, a database for
 *   every file.
 */
import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

const alias = {
  "@": fileURLToPath(new URL("./src", import.meta.url)),
  // The real package throws outside a React Server Components build.
  "server-only": fileURLToPath(new URL("./tests/fixtures/empty.ts", import.meta.url)),
}

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: "tests/integration/support/global.ts",
          setupFiles: [
            "tests/integration/support/own-database.ts",
            "tests/integration/support/request.ts",
          ],
        },
      },
    ],
  },
})
