"use client"
/**
 * Hands the token of an invite link over to the server.
 *
 * @module components/domain/access/invite-token
 */

import { Lock } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { useAction } from "@/hooks/use-action"
import { paths } from "@/lib/paths"
import { openInvite } from "@/server/actions/invites"

/**
 * Reads the token from the fragment, sends it to the server, which keeps it in a cookie, and
 * leaves only the id of the invite in the address bar. The cookie is common to all tabs, the
 * address is not: by the id the page notices that another tab has opened a different invite.
 *
 * The state of an invite opened earlier is not shown while a new link is being read: a person
 * must not join one group with the link of another in the address bar.
 *
 * @param props.invite - Id of the invite in the cookie when the page was opened without a token.
 * @param props.children - State of the invite as the server sees it.
 */
export function InviteToken({
  invite,
  children,
}: {
  invite: string | null
  children: ReactNode
}) {
  /** `undefined`: the address has not been read yet. `null`: there is no token in it. */
  const [token, setToken] = useState<string | null>()

  useEffect(() => {
    const read = () => setToken(window.location.hash.slice(1) || null)
    read()
    window.addEventListener("hashchange", read)
    // Opened without a link, for example from the browser history: this tab now shows this invite.
    if (invite && !window.location.hash && !window.location.search) keepInvite(invite)
    return () => window.removeEventListener("hashchange", read)
    // Only the invite of the first moment counts: later the cookie may belong to another tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (token === undefined) return <Waiting />
  if (token === null) return children
  return (
    <Opening
      key={token}
      token={token}
      onOpened={(opened) => {
        // The answer may belong to a link that has been replaced in the address meanwhile.
        if (window.location.hash.slice(1) !== token) return
        // After the answer: until then a reload still has the token to send.
        keepInvite(opened)
        setToken(null)
      }}
    />
  )
}

/** Writes the invite of this tab into its address, without a request to the server. */
const keepInvite = (invite: string | null) =>
  window.history.replaceState(null, "", paths.joinInvite(invite))

const Waiting = () => <p role="status">Проверяем приглашение…</p>

/** Sends one token and explains a failure. */
function Opening({
  token,
  onOpened,
}: {
  token: string
  onOpened: (invite: string | null) => void
}) {
  const { run, retry, pending, error, lost } = useAction(openInvite, ({ invite }) =>
    onOpened(invite)
  )

  useEffect(() => {
    run({ token })
    // The component lives as long as its token: one token is sent once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (error) {
    return (
      <Empty icon={Lock} heading="h1" title="Ссылка не открылась">
        <p>
          {error.code === "validation"
            ? "Похоже, адрес скопирован не полностью. Откройте ссылку из сообщения ещё раз или попросите новую."
            : error.message}
        </p>
      </Empty>
    )
  }
  if (!lost) return <Waiting />
  return (
    <>
      <Alert tone="error" title="Сервер не ответил">
        <p>Приглашение не проверено. Проверьте связь и попробуйте ещё раз.</p>
      </Alert>
      <Button pending={pending} onClick={retry}>
        Попробовать ещё раз
      </Button>
    </>
  )
}
