import { existsSync } from "node:fs"

/** Loads `.env` for scripts that run outside Next.js. Variables already set win. */
export function loadEnv(): void {
  if (existsSync(".env")) process.loadEnvFile(".env")
}
