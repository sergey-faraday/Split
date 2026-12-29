/**
 * Keeps the token of an opened invite while a person registers or signs in.
 *
 * The browser sends the token once, from the fragment of the link; after that it lives in an
 * HttpOnly cookie, so it is absent from addresses, logs and the browser history.
 *
 * @module server/auth/invite-cookie
 */

import "server-only"
import { clearCookie, readCookie, writeCookie } from "./session"

const NAME = "invite"
const MAX_AGE_SECONDS = 86_400

/** Returns the token of the opened invite, if any. */
export const readInviteToken = () => readCookie(NAME)

/** Remembers the token for a day. Works only inside a server action. */
export const keepInviteToken = (token: string) =>
  writeCookie(NAME, token, MAX_AGE_SECONDS)

/** Forgets the token. Works only inside a server action. */
export const dropInviteToken = () => clearCookie(NAME)
