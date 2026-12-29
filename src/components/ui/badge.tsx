/**
 * Small label next to a name or a title.
 *
 * @module components/ui/badge
 */

import type { ReactNode } from "react"

/** Small grey pill, for example "Вы" or "Отменён". White when the row behind it turns grey. */
export function Badge({ children }: { children: ReactNode }) {
  return (
    <span
      data-slot="badge"
      className="inline-block rounded-full bg-muted px-2 py-0.5 align-middle text-xs font-semibold whitespace-nowrap in-[a:hover]:bg-background in-[tr:hover]:bg-background"
    >
      {children}
    </span>
  )
}
