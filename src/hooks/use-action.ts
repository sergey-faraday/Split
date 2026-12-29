"use client"
/**
 * Calls a server action from a form and keeps what the person needs to know about the outcome.
 *
 * @module hooks/use-action
 */

import { unstable_rethrow } from "next/navigation"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react"
import type { Action, ActionError } from "@/contract/result"
import { useViewer } from "./viewer"

/** State of the last call. */
export interface ActionState<Input, Output> {
  /** Sends the input. Ignored while the previous call is running. */
  run: (input: Input) => void
  pending: boolean
  /** The server refused; nothing has been saved. */
  error: ActionError | null
  /**
   * The answer did not arrive, so it is unknown whether the record was saved. Sending the same
   * input again is safe: it carries the same key.
   */
  lost: boolean
  /**
   * The answer is still unknown, and it cannot be checked now: another person has signed in, so
   * the server did not look for the record. `lost` stays true.
   */
  switched: boolean
  /** Sends the last input again with the same key. */
  retry: () => void
  /** Clears the messages, for example when the person changes a value. */
  reset: () => void
  /** Result of the last successful call. */
  data: Output | null
}

/**
 * Wraps a server action.
 *
 * @param action - Action from `src/server/actions`.
 * @param onSuccess - Called after a successful save, not after a redirect.
 */
export function useAction<Input, Output>(
  action: Action<Input, Output>,
  onSuccess?: (data: Output) => void
): ActionState<Input, Output> {
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<ActionError | null>(null)
  const [lost, setLost] = useState(false)
  const [switched, setSwitched] = useState(false)
  const [data, setData] = useState<Output | null>(null)
  const running = useRef(false)
  const last = useRef<Input | null>(null)
  const unanswered = useRef(false)
  const viewer = useViewer()

  const reset = useCallback(() => {
    unanswered.current = false
    setError(null)
    setLost(false)
    setSwitched(false)
  }, [])

  const run = (input: Input) => {
    // State updates are asynchronous; the ref stops a second click in the same frame.
    if (running.current) return
    running.current = true
    last.current = input
    startTransition(async () => {
      try {
        const result = await action(input, viewer)
        // This refusal is about the repeated request. It says nothing about the first one.
        const unchecked =
          unanswered.current && !result.ok && result.error.code === "session_changed"
        unanswered.current = unchecked
        startTransition(() => {
          setLost(unchecked)
          setSwitched(unchecked)
          setError(result.ok || unchecked ? null : result.error)
          if (result.ok) {
            setData(result.data)
            onSuccess?.(result.data)
          }
        })
      } catch (failure) {
        unstable_rethrow(failure)
        unanswered.current = true
        startTransition(() => {
          setError(null)
          setSwitched(false)
          setLost(true)
        })
      } finally {
        running.current = false
      }
    })
  }

  const retry = () => {
    if (last.current !== null) run(last.current)
  }

  return { run, retry, pending, error, lost, switched, reset, data }
}

/**
 * Props for a `<form>`.
 *
 * `onSubmit` handles the usual case and keeps the typed values. `action` handles a form that was
 * submitted before the scripts loaded: React replays it, and the password never appears in the
 * address of the page.
 *
 * @param submit - Receives the values of the form.
 */
export function formProps(submit: (data: FormData) => void) {
  return {
    noValidate: true,
    action: submit,
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      submit(new FormData(event.currentTarget))
    },
  }
}

/** A wrong field, or any field of a group that is wrong as a whole, see `ManualSplit`. */
const WRONG = "[aria-invalid=true], [data-invalid] input"

/** Moves the focus to the first wrong field each time a new set of errors appears. */
export function useFocusOnError(errors: unknown) {
  const ref = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (errors) ref.current?.querySelector<HTMLElement>(WRONG)?.focus()
  }, [errors])
  return ref
}
