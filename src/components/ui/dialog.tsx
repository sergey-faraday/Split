"use client"
/**
 * Modal dialog on the native `<dialog>`: the browser keeps the focus inside, closes on Escape,
 * makes the page behind inert and returns the focus to the button that opened the dialog.
 *
 * @module components/ui/dialog
 */

import { X } from "lucide-react"
import { useEffect, useId, useRef, type ReactNode } from "react"
import { Button } from "./button"

/**
 * A dialog with a title, a scrolling body and actions that always stay visible: on a phone it
 * follows the visible part of the screen, so the keyboard never covers them.
 *
 * @param props.locked - Ignores Escape and clicks outside while a request is running.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  footer,
  locked = false,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  footer?: ReactNode
  locked?: boolean
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      data-slot="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onClose={onClose}
      onCancel={(event) => locked && event.preventDefault()}
      onClick={(event) => {
        // The padding belongs to inner blocks, so the dialog itself is hit only by the backdrop.
        if (event.target === ref.current && !locked) ref.current.close()
      }}
      className="fixed inset-x-0 top-(--visible-top) bottom-(--keyboard-inset) m-auto h-fit w-[calc(100%-2rem)] max-w-[29.375rem] dialog-motion overflow-hidden rounded-xl bg-background text-foreground"
    >
      <div className="flex max-h-[calc(var(--visible-height)-2rem)] flex-col keyboard:max-h-[calc(var(--visible-height)-1rem)]">
        <header className="flex items-start justify-between gap-3 px-4.5 pt-4.5 pb-2 md:px-7 md:pt-7 keyboard:pt-3 keyboard:pb-0">
          <div className="min-w-0 pt-1.5">
            <h2 id={`${id}-title`} className="display text-2xl">
              {title}
            </h2>
            {description && (
              <p
                id={`${id}-description`}
                className="mt-1 text-sm text-muted-foreground keyboard:hidden"
              >
                {description}
              </p>
            )}
          </div>
          <Button
            variant="soft"
            size="icon"
            aria-label="Закрыть"
            disabled={locked}
            onClick={() => ref.current?.close()}
          >
            <X aria-hidden />
          </Button>
        </header>
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-4.5 py-2 md:px-7">
          {children}
        </div>
        {footer && (
          <footer className="flex flex-col gap-1.5 px-4.5 pt-3 pb-4.5 md:px-7 md:pb-7 keyboard:py-2">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  )
}
