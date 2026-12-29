/**
 * Prepares a clean checkout for local work: `.env`, database, migrations, demo data.
 * Safe to run again: every step skips what is already done.
 *
 * Usage: `pnpm local`, then `pnpm dev`.
 */
import { execSync } from "node:child_process"
import { copyFileSync, existsSync } from "node:fs"

const run = (command) => execSync(command, { stdio: "inherit" })

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env")
  console.log("Создан .env из .env.example")
}
run("pnpm db:up")
run("pnpm db:migrate")
run("pnpm db:seed")
console.log("\nГотово. Запустите pnpm dev и откройте http://localhost:3000")
