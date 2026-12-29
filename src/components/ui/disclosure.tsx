/**
 * Text that opens on demand: explanations and long lists.
 *
 * @module components/ui/disclosure
 */

import { cn } from "cn"
import { ChevronDown, Info } from "lucide-react"
import type { ReactNode } from "react"

/** Arrow of a disclosure. Its `details` needs the class `group`. */
export function DisclosureArrow({ className }: { className?: string }) {
  return (
    <ChevronDown
      aria-hidden
      className={cn(
        "size-4.5 shrink-0 transition-transform duration-(--duration-base) ease-in-out group-open:rotate-180",
        className
      )}
    />
  )
}

/** Grey block with a title, an optional note and content that opens under them. */
export function Disclosure({
  title,
  note,
  className,
  children,
}: {
  title: ReactNode
  note?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <details
      data-slot="disclosure"
      className={cn("group rounded-[1.125rem] bg-muted px-4", className)}
    >
      <summary className="flex min-h-13.5 list-none items-center gap-2.5 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <Info aria-hidden className="size-5 shrink-0" />
        <span className="min-w-0 flex-1">
          {title}
          {note && (
            <span className="block font-normal text-muted-foreground">{note}</span>
          )}
        </span>
        <DisclosureArrow />
      </summary>
      <div className="pb-4 text-sm">{children}</div>
    </details>
  )
}
