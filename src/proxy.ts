/**
 * Tells the server the full address of the requested page: server components do not see it
 * otherwise. It is used only to return a person to the same place after signing in.
 *
 * Access is not checked here. It is checked where the data is read, see `src/server/dal/access.ts`.
 *
 * @module proxy
 */

import { NextResponse, type NextRequest } from "next/server"
import { PATH_HEADER } from "@/lib/paths"

/** Writes the address into a request header, replacing whatever the client has sent. */
export function proxy(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone()
  url.searchParams.delete("_rsc")
  const headers = new Headers(request.headers)
  headers.set(PATH_HEADER, url.pathname + url.search)
  return NextResponse.next({ request: { headers } })
}

/** Pages behind the sign-in. */
export const config = { matcher: ["/g/:path*", "/groups/:path*"] }
