"use client"
/**
 * Address with a "copy" button.
 *
 * @module components/domain/access/copy-link
 */

import { Check, Copy } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/field"

/**
 * Shows the whole link. Where the clipboard is not available, the link is selected instead. Use
 * `key={url}`: "copied" must not stay on the screen next to a new link.
 */
export function CopyLink({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle")

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setState("copied")
    } catch {
      document.querySelector<HTMLInputElement>("#invite-link")?.select()
      setState("selected")
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        id="invite-link"
        readOnly
        value={url}
        aria-label="Ссылка-приглашение"
        onFocus={(event) => event.target.select()}
        className="border-input! bg-background! text-ellipsis"
      />
      <Button variant="dark" onClick={copy}>
        {state === "copied" ? (
          <Check aria-hidden className="appear" />
        ) : (
          <Copy aria-hidden />
        )}
        {state === "copied" ? "Скопировано" : "Скопировать"}
      </Button>
      <span role="status" className="sr-only">
        {state === "copied" && "Ссылка скопирована"}
        {state === "selected" && "Ссылка выделена, скопируйте её вручную"}
      </span>
    </div>
  )
}
