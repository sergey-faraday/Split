/**
 * Filters of a list. They are links: the choice is a part of the address and works without
 * scripts.
 *
 * @module components/domain/history/filter-chips
 */

import { cn } from "cn"
import { Link } from "@/components/ui/link"

/** One filter with the number of records it leaves. */
interface FilterChip {
  label: string
  count: number
  href: string
  current: boolean
}

/** Row of filters. */
export function FilterChips({
  label,
  chips,
}: {
  label: string
  chips: readonly FilterChip[]
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={chip.href}
          scroll={false}
          aria-current={chip.current ? "true" : undefined}
          className={cn(
            "flex min-h-11 pressable items-center gap-1.5 rounded-full px-4 text-sm font-semibold",
            chip.current ? "bg-dark text-white" : "bg-muted hover:bg-border"
          )}
        >
          {chip.label}
          <span className={cn("font-normal", !chip.current && "text-muted-foreground")}>
            {chip.count}
          </span>
        </Link>
      ))}
    </nav>
  )
}
