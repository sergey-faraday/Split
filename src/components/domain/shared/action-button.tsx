"use client"
/**
 * Button that runs an action at once: sign out, join, "not now".
 *
 * @module components/domain/shared/action-button
 */

import type { ComponentProps, ReactNode } from "react"
import { Alert } from "@/components/ui/alert"
import { Button, TextButton } from "@/components/ui/button"
import { describeError } from "@/contract/errors"
import type { Action } from "@/contract/result"
import { useAction } from "@/hooks/use-action"

/** The input is required exactly when the action needs one. */
type WithInput<Input> = undefined extends Input ? { input?: Input } : { input: Input }

/** Runs the action. A refusal is shown right above the button. */
export function ActionButton<Input>({
  action,
  input,
  look = "button",
  children,
  ...props
}: {
  action: Action<Input, unknown>
  look?: "button" | "link"
  children: ReactNode
} & WithInput<Input> &
  Pick<ComponentProps<typeof Button>, "variant" | "size" | "className">) {
  const { run, pending, error, lost, switched } = useAction(action)
  const message = switched
    ? describeError("session_changed")
    : lost
      ? "Сервер не ответил. Попробуйте ещё раз"
      : error?.message
  const start = () => run(input as Input)
  return (
    <>
      {message && <Alert tone="error" title={message} />}
      {look === "link" ? (
        <TextButton onClick={start} aria-disabled={pending} {...props}>
          {children}
        </TextButton>
      ) : (
        <Button onClick={start} pending={pending} {...props}>
          {children}
        </Button>
      )}
    </>
  )
}
