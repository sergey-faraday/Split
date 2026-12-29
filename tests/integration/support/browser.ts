/**
 * Browsers of test people: each has its own cookies. {@link as} runs code on behalf of one.
 *
 * @module tests/integration/support/browser
 */
import { AsyncLocalStorage } from "node:async_hooks"
import { randomInt } from "node:crypto"
import type { ActionResult, DuplicateTransfer } from "@/contract/result"
import type { PlanRow } from "@/core/settle"

const HOST = "localhost:3000"

/** Cookies and headers of one person. */
export interface TestBrowser {
  cookies: Map<string, string>
  headers: Record<string, string>
}

/** Address in a network of its own: registrations are limited per network. */
const randomIp = () => `10.${randomInt(256)}.${randomInt(256)}.7`

/** Creates a browser without cookies. */
export function openBrowser(): TestBrowser {
  return {
    cookies: new Map(),
    headers: { host: HOST, origin: `http://${HOST}`, "x-forwarded-for": randomIp() },
  }
}

const requests = new AsyncLocalStorage<TestBrowser>()

/** The browser whose request is being handled. Parallel requests do not mix. */
export function currentBrowser(): TestBrowser {
  const found = requests.getStore()
  if (!found) throw new Error("Wrap the call in as(person, ...)")
  return found
}

/** How an action ended. */
export type Outcome<T> =
  | { kind: "ok"; data: T }
  | {
      kind: "refused"
      code: string
      fields: Record<string, string>
      plan?: PlanRow[]
      duplicate?: DuplicateTransfer
    }
  | { kind: "not_found" }
  | { kind: "redirect"; to: string }

/**
 * Runs an action in the given browser and names the way it ended: `redirect()` and `notFound()`
 * of Next.js throw errors with a `digest`.
 */
export async function as<T>(
  person: { browser: TestBrowser },
  action: () => Promise<ActionResult<T>>
): Promise<Outcome<T>> {
  try {
    const result = await requests.run(person.browser, action)
    if (result.ok) return { kind: "ok", data: result.data }
    const { code, fields = {}, plan, duplicate } = result.error
    return {
      kind: "refused",
      code,
      fields,
      ...(plan && { plan }),
      ...(duplicate && { duplicate }),
    }
  } catch (error) {
    const digest = String((error as { digest?: string }).digest ?? "")
    if (digest.startsWith("NEXT_REDIRECT")) {
      return { kind: "redirect", to: digest.split(";")[2]! }
    }
    if (digest === "NEXT_HTTP_ERROR_FALLBACK;404") return { kind: "not_found" }
    throw error
  }
}
