/**
 * End-to-end tests run against the production build with its own database, so they never touch the
 * data of `pnpm dev`.
 *
 * - `phone` runs every spec, `desktop` all but the keyboard and the plain answers of the server;
 * - `safari` repeats the main scenario in WebKit with the size of an iPhone.
 */
import { defineConfig, devices } from "@playwright/test"
import { DATABASE, ORIGIN, PORT } from "./tests/e2e/support/server"
import { testDatabaseUrl } from "./tests/support/database"

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/support/setup.ts",
  fullyParallel: true,
  workers: "50%",
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  expect: { timeout: 7_000 },
  use: { baseURL: ORIGIN, locale: "ru-RU", trace: "retain-on-failure" },
  projects: [
    {
      name: "phone",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } },
    },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } },
      testIgnore: ["keyboard.spec.ts", "responses.spec.ts"],
    },
    { name: "safari", use: devices["iPhone 15"], testMatch: "scenario.spec.ts" },
  ],
  webServer: {
    command: `pnpm run build && pnpm exec next start -H localhost -p ${PORT}`,
    url: `${ORIGIN}/login`,
    timeout: 120_000,
    env: { DATABASE_URL: testDatabaseUrl(DATABASE), APP_URL: ORIGIN },
  },
})
