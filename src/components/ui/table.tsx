/**
 * Table for numbers. Used from 768 px; narrower screens show the same data as cards.
 *
 * @module components/ui/table
 */

import { cn } from "cn"
import type { ComponentProps } from "react"

/** Table with a caption for screen readers. */
export function Table({
  caption,
  className,
  children,
  ...props
}: ComponentProps<"table"> & { caption: string }) {
  return (
    <table
      data-slot="table"
      className={cn("w-full border-collapse text-left text-sm", className)}
      {...props}
    >
      <caption className="sr-only">{caption}</caption>
      {children}
    </table>
  )
}

type CellProps = { numeric?: boolean }

const cell = (numeric: boolean | undefined) =>
  cn("px-1.5 py-3 align-middle", numeric && "text-right")

/** Column heading. */
export function TableHead({
  numeric,
  className,
  ...props
}: ComponentProps<"th"> & CellProps) {
  return (
    <th
      scope="col"
      className={cn(
        cell(numeric),
        "text-[0.8125rem] font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

/** Cell with a value. */
export function TableCell({
  numeric,
  className,
  ...props
}: ComponentProps<"td"> & CellProps) {
  return <td className={cn(cell(numeric), className)} {...props} />
}

/** Cell that names its row. Even a name without spaces wraps instead of widening the page. */
export function TableRowHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="row"
      className={cn(
        cell(false),
        "min-w-20 font-semibold wrap-anywhere md:min-w-24",
        className
      )}
      {...props}
    />
  )
}

/** Row with a separator. `total` marks the control row at the bottom. */
export function TableRow({
  total = false,
  className,
  ...props
}: ComponentProps<"tr"> & { total?: boolean }) {
  return (
    <tr
      className={cn(
        "border-b transition-colors duration-(--duration-fast)",
        total
          ? "border-b-0 bg-muted font-semibold *:py-4 *:first:rounded-l-md *:first:pl-3.5 *:last:rounded-r-md"
          : "in-[tbody]:hover:bg-muted",
        className
      )}
      {...props}
    />
  )
}
