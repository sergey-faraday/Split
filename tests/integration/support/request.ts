/**
 * Stands in for the HTTP request: server actions read cookies and headers from here. Everything
 * below that line (factories, data layer, PostgreSQL) is real.
 */
import { vi } from "vitest"
import { currentBrowser } from "./browser"

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = currentBrowser().cookies.get(name)
      return value === undefined ? undefined : { name, value }
    },
    set: (name: string, value: string, options: { maxAge?: number }) => {
      if (options.maxAge === 0) currentBrowser().cookies.delete(name)
      else currentBrowser().cookies.set(name, value)
    },
  }),
  headers: async () => new Headers(currentBrowser().headers),
}))

vi.mock("next/cache", () => ({ revalidatePath: () => {} }))
