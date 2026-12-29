"use client"
/**
 * Button that asks before it voids a record or replaces the invite link.
 *
 * @module components/domain/shared/confirm-button
 */

import { useRouter } from "next/navigation"
import { useState, type ComponentProps, type ReactNode } from "react"
import { Alert } from "@/components/ui/alert"
import { Button, TextButton } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import type { Action } from "@/contract/result"
import { useAction } from "@/hooks/use-action"
import { announce } from "@/lib/announce"
import { LostResponse } from "./lost-response"

/**
 * Opens a confirmation and runs the action.
 *
 * A request whose answer was lost is kept: opening the dialog again returns to it. After a
 * refusal or a lost answer closing refreshes the page, because it may be out of date.
 *
 * @param props.action - Server action that returns nothing.
 * @param props.input - Its input, already complete.
 * @param props.done - What to announce after the change.
 */
export function ConfirmButton<Input>({
  action,
  input,
  title,
  confirm,
  done,
  destructive = false,
  look = "button",
  label,
  children,
  ...button
}: {
  action: Action<Input>
  input: Input
  title: string
  confirm: string
  done: string
  destructive?: boolean
  look?: "button" | "link"
  label: ReactNode
  children: ReactNode
} & Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">) {
  const [open, setOpen] = useState(false)
  const change = useAction(action, () => {
    setOpen(false)
    announce(done)
  })
  const router = useRouter()
  const show = () => {
    if (!change.pending && !change.lost) change.reset()
    setOpen(true)
  }
  const close = () => {
    // The native dialog reports a close that this function itself has started.
    if (!open) return
    setOpen(false)
    if (change.error || change.lost) router.refresh()
  }
  const outdated = change.error?.code === "already_voided"
  return (
    <>
      {look === "link" ? (
        <TextButton onClick={show}>{label}</TextButton>
      ) : (
        <Button variant="soft" onClick={show} {...button}>
          {label}
        </Button>
      )}
      <Dialog
        open={open}
        onClose={close}
        title={title}
        locked={change.pending}
        footer={
          outdated ? (
            <Button onClick={close}>Показать свежие данные</Button>
          ) : (
            <>
              <Button
                variant={destructive ? "destructive" : "default"}
                pending={change.pending}
                onClick={() => (change.lost ? change.retry() : change.run(input))}
              >
                {change.lost ? "Проверить" : confirm}
              </Button>
              <TextButton
                className="min-h-11 self-center"
                disabled={change.pending}
                onClick={close}
              >
                Не менять
              </TextButton>
            </>
          )
        }
      >
        {children}
        {change.lost && <LostResponse switched={change.switched} />}
        {change.error && <Alert tone="error" title={change.error.message} />}
      </Dialog>
    </>
  )
}
