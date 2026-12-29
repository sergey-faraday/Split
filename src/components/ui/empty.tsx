/**
 * Empty state: what is missing and what to do next.
 *
 * @module components/ui/empty
 */

import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Disc } from "./disc"

/** Centred icon, title, text and actions. `heading` is 1 when the block is the whole page. */
export function Empty({
  icon: Icon,
  title,
  heading: Heading = "h2",
  children,
  action,
}: {
  icon: LucideIcon
  title: string
  heading?: "h1" | "h2"
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div
      data-slot="empty"
      className="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-2 py-10 text-center text-balance"
    >
      <Disc tone="lavender" size="lg" className="mb-1.5">
        <Icon />
      </Disc>
      <Heading className="display text-2xl">{title}</Heading>
      {children && (
        <div className="flex flex-col gap-2 text-muted-foreground">{children}</div>
      )}
      {action && <div className="mt-2.5 flex flex-col items-center gap-3">{action}</div>}
    </div>
  )
}
