/**
 * Addresses of the pages. Links are built here so that a route can be renamed in one place.
 *
 * @module lib/paths
 */

/** Pages of a group and pages outside groups. */
export const paths = {
  home: "/",
  login: "/login",
  register: "/register",
  join: "/join",
  /**
   * The invite shown in this tab. Another tab may open a different one meanwhile. `null` is a
   * link that does not exist: its tab must not pick up the invite of another tab either.
   */
  joinInvite: (invite: string | null) => `/join?invite=${invite ?? "unknown"}`,
  groups: "/groups",
  newGroup: "/groups/new",
  group: (id: string) => `/g/${id}`,
  expenses: (id: string) => `/g/${id}/expenses`,
  balances: (id: string) => `/g/${id}/balances`,
  categories: (id: string) => `/g/${id}/categories`,
  members: (id: string) => `/g/${id}/members`,
  explain: (id: string, member?: number) =>
    `/g/${id}/explain${member ? `?member=${member}` : ""}`,
  newExpense: (id: string) => `/g/${id}/expenses/new`,
  expense: (id: string, expenseId: string) => `/g/${id}/expenses/${expenseId}`,
  editExpense: (id: string, expenseId: string) => `/g/${id}/expenses/${expenseId}/edit`,
} as const

/** Request header with the address of the page. Always written by `src/proxy.ts`. */
export const PATH_HEADER = "x-path"

/**
 * Accepts only a path inside this site, so the `next` parameter of the sign-in page cannot send
 * a person to a foreign address.
 *
 * @returns The path, or `null` when the value is missing or leads outside.
 */
export function localPath(value: unknown): string | null {
  if (typeof value !== "string" || !/^\/(?![/\\])[\w\-/?=&.%]*$/.test(value)) return null
  return value
}
