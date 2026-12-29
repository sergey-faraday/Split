/**
 * The signed-in user, or the way to the sign-in page and back.
 *
 * @module server/auth/require-user
 */

import "server-only"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { localPath, PATH_HEADER, paths } from "@/lib/paths"
import { getUser, type Reader } from "./session"

/**
 * Returns the signed-in user or redirects to the sign-in page, which later returns the person to
 * the page they were on, with its filters.
 */
export async function requireUser(): Promise<Reader> {
  const user = await getUser()
  if (user) return user
  const path = (await headers()).get(PATH_HEADER)
  const next = localPath(path) ?? localPath(path?.split("?")[0])
  redirect(next ? `${paths.login}?next=${encodeURIComponent(next)}` : paths.login)
}
