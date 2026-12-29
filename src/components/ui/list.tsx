/**
 * Rows divided by thin lines: the main way to show records and pairs "name, value".
 *
 * @module components/ui/list
 */

import { cn } from "cn"
import { ChevronRight } from "lucide-react"
import { Link } from "./link"
import type { ComponentProps, ReactNode } from "react"

/** List of rows with lines between them. */
export function List({ className, ...props }: ComponentProps<"ul">) {
  return (
    <ul
      data-slot="list"
      className={cn("mt-2 *:not-last:border-b", className)}
      {...props}
    />
  )
}

/** Text on the left, a value on the right; the value never wraps under the text. */
export function Row({
  children,
  icon,
  note,
  value,
  valueNote,
  className,
}: {
  children: ReactNode
  /** Circle in front of the text: an avatar or a category. */
  icon?: ReactNode
  note?: ReactNode
  value?: ReactNode
  valueNote?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex min-h-13 items-center gap-3 py-3", className)}>
      {icon}
      <div className="min-w-0 flex-1">
        <div className="font-medium">{children}</div>
        {note && <div className="mt-0.5 text-sm text-muted-foreground">{note}</div>}
      </div>
      {(value ?? valueNote) !== undefined && (
        <div className="shrink-0 text-right">
          <span className="font-semibold">{value}</span>
          {valueNote && (
            <div className="mt-0.5 text-sm text-muted-foreground">{valueNote}</div>
          )}
        </div>
      )}
    </div>
  )
}

/** A row that opens a page. The whole row is one link. */
export function LinkRow({
  href,
  chevron = true,
  ...props
}: ComponentProps<typeof Row> & { href: string; chevron?: boolean }) {
  return (
    <Link
      href={href}
      className="group -mx-2 flex items-center gap-2 rounded-sm px-2 transition-colors duration-(--duration-fast) hover:bg-muted"
    >
      <Row {...props} className={cn("min-w-0 flex-1", props.className)} />
      {chevron && (
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 transition-transform duration-(--duration-press) ease-out group-hover:translate-x-[3px]"
        />
      )}
    </Link>
  )
}

/** Control row at the bottom of a list or a card. */
export function TotalRow({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 rounded-md bg-muted px-3.5 py-3.5 text-sm font-semibold">
      <span>{label}</span>
      {value}
    </div>
  )
}
