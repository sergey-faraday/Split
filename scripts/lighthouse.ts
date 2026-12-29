/**
 * Measures the production build in Google Chrome with Lighthouse: every kind of page, phone and
 * desktop. Prints a table, writes full reports to `reports/lighthouse` and fails when a score is
 * lower than the budget.
 *
 * Usage: `pnpm build && pnpm lighthouse`, or `pnpm lighthouse /groups` for one page.
 * Needs Google Chrome and the demo data (`pnpm local`).
 *
 * To see the pages behind the sign-in it writes a session of the demo account into the database
 * from `DATABASE_URL` and deletes it at the end. Therefore it works only with a local database.
 */
import { spawn } from "node:child_process"
import { createHash, randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import lighthouse, { desktopConfig } from "lighthouse"
import { Client } from "pg"
import { DEMO_IDS } from "./demo/id"
import { loadEnv } from "./env"

loadEnv()

const PORT = 3400
const CHROME_PORT = 9333
const BASE = `http://localhost:${PORT}`
const REPORTS = "reports/lighthouse"
const PUBLIC = ["/", "/login", "/register"]
const INSIDE = [
  "",
  "/expenses",
  "/balances",
  "/categories",
  "/members",
  "/explain",
  "/expenses/new",
]
/** Pages behind the sign-in are never indexed, so their SEO score means nothing. */
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"] as const
const BUDGET = { performance: 95, accessibility: 100, "best-practices": 100, seo: 100 }

/** Cleanups of what has been started, the last one first. */
const cleanups: (() => unknown)[] = []

/** Runs every cleanup, even when another one fails. */
async function cleanUp() {
  for (const run of cleanups.reverse()) {
    try {
      await run()
    } catch (error) {
      console.error("Не удалось убрать за собой:", error)
    }
  }
}

/** Opens a session for the demo user the way the site does it, without knowing the password. */
async function demoSession() {
  const { hostname } = new URL(process.env.DATABASE_URL ?? "postgres://missing")
  if (!["127.0.0.1", "localhost", "[::1]"].includes(hostname)) {
    throw new Error(`Замер пишет временную сессию, а база не локальная: ${hostname}`)
  }
  const database = new Client({ connectionString: process.env.DATABASE_URL })
  cleanups.push(() => database.end())
  await database.connect()
  const token = randomBytes(32).toString("base64url")
  const hash = createHash("sha256").update(token).digest("hex")
  const { rows } = await database.query<{ group_id: string }>(
    `with me as (select id from users where email = 'dima@demo.local'),
          session as (insert into sessions (token_hash, user_id, expires_at)
                      select $1, id, now() + interval '1 hour' from me)
     select group_id from memberships join me on user_id = me.id
     where group_id between $2 and $3 order by group_id desc limit 1`,
    [hash, ...DEMO_IDS]
  )
  cleanups.push(() =>
    database.query("delete from sessions where token_hash = $1", [hash])
  )
  if (!rows[0]) throw new Error("Нет демо-данных. Выполните pnpm demo:reset")
  return { cookie: `session=${token}`, group: `/g/${rows[0].group_id}` }
}

/** Starts the built site and waits until it answers. */
async function startSite() {
  const server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], {
    env: { ...process.env, APP_URL: BASE },
    stdio: "ignore",
  })
  cleanups.push(() => server.kill())
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) throw new Error("Сайт не запустился. Есть ли сборка?")
    if (
      await fetch(`${BASE}/login`).then(
        (response) => response.ok,
        () => false
      )
    )
      return
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error("Сайт не ответил за 10 секунд")
}

/** Measures the pages and prints the tables. Returns false when a score is below the budget. */
async function measure(): Promise<boolean> {
  const session = await demoSession()
  await startSite()
  const chrome = await chromium.launch({
    channel: "chrome",
    args: [`--remote-debugging-port=${CHROME_PORT}`],
  })
  cleanups.push(() => chrome.close())
  const asked = process.argv.slice(2)
  const pages = [
    ...PUBLIC,
    "/groups",
    "/groups/new",
    ...INSIDE.map((path) => session.group + path),
  ]
  let passed = true
  // Reports of another build must not lie next to the new ones.
  if (asked.length === 0) rmSync(REPORTS, { recursive: true, force: true })
  mkdirSync(REPORTS, { recursive: true })
  const summary: Record<string, unknown> = {
    build: readFileSync(".next/BUILD_ID", "utf8"),
    measuredAt: new Date().toISOString(),
  }
  for (const device of ["phone", "desktop"] as const) {
    const table = []
    // The first run after the start pays for a cold browser, not for the page: it is not counted.
    await lighthouse(`${BASE}/login`, { port: CHROME_PORT, logLevel: "error" })
    for (const path of asked.length ? asked : pages) {
      const isPublic = PUBLIC.includes(path)
      const result = await lighthouse(
        BASE + path,
        {
          port: CHROME_PORT,
          output: "html",
          logLevel: "error",
          onlyCategories: CATEGORIES.filter((id) => isPublic || id !== "seo"),
          extraHeaders: isPublic ? {} : { Cookie: session.cookie },
        },
        device === "desktop" ? desktopConfig : undefined
      )
      if (!result) throw new Error(`Нет результата для ${path}`)
      const { audits, categories, finalDisplayedUrl } = result.lhr
      if (new URL(finalDisplayedUrl).pathname !== path) {
        throw new Error(`Вместо ${path} открылась ${finalDisplayedUrl}`)
      }
      const name = path.replace(session.group, "/g/[id]")
      const scores = Object.fromEntries(
        Object.values(categories).map(({ id, score }) => {
          const value = Math.round((score ?? 0) * 100)
          if (value < BUDGET[id as keyof typeof BUDGET]) passed = false
          return [id, value]
        })
      )
      const value = (id: string) => audits[id]?.displayValue?.replace("\u00a0", " ")
      table.push({
        page: name,
        ...scores,
        LCP: value("largest-contentful-paint"),
        TBT: value("total-blocking-time"),
        CLS: value("cumulative-layout-shift"),
        size: value("total-byte-weight")?.replace("Total size was ", ""),
      })
      const file = `${device}${name.replace(/[^\w]+/g, "-")}`
      writeFileSync(`${REPORTS}/${file}.html`, result.report as string)
      writeFileSync(`${REPORTS}/${file}.json`, JSON.stringify(result.lhr))
    }
    console.log(`\n${device}`)
    console.table(table)
    summary[device] = table
  }
  // The build id connects the numbers with the code that was measured.
  const name = asked.length ? "partial.json" : "summary.json"
  writeFileSync(`${REPORTS}/${name}`, JSON.stringify(summary, null, 2))
  return passed
}

try {
  if (!(await measure())) {
    console.error("Оценка ниже бюджета, подробности в reports/lighthouse")
    process.exitCode = 1
  }
} finally {
  await cleanUp()
}
