/**
 * Message inside the page. There are no toasts: they vanish before they are read.
 *
 * @module components/ui/alert
 */

import { cn } from "cn"
import { CircleAlert, Info, TriangleAlert } from "lucide-react"
import type { ReactNode } from "react"

const ICONS = { info: Info, warning: TriangleAlert, error: CircleAlert }

/**
 * A note with an icon.
 *
 * @param props.tone - `info` explains, `warning` asks to look again, `error` says that nothing
 *   has been saved. Errors and warnings are announced by screen readers when they appear.
 */
export function Alert({
  tone = "info",
  title,
  children,
}: {
  tone?: keyof typeof ICONS
  title?: ReactNode
  children?: ReactNode
}) {
  const Icon = ICONS[tone]
  return (
    <div
      data-slot="alert"
      role={tone === "error" ? "alert" : tone === "warning" ? "status" : undefined}
      className={cn(
        "flex gap-2.5 rounded-md p-4 text-sm",
        tone === "info" && "bg-lavender-soft",
        tone === "warning" && "appear bg-warning-soft text-warning-foreground",
        tone === "error" && "appear bg-error-soft text-error-foreground"
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  )
}
