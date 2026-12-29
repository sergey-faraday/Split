/**
 * Long lists: which part to show and the link to the next part. The state lives in the address,
 * so it survives a reload and the "back" button.
 *
 * `24` means the first 24 records, `2001-2012` the records from 2 001 to 2 012. A list grows by a
 * press until it is {@link MAX_ROWS} long, then the next part starts on a page of its own.
 *
 * @module components/domain/history/show-more
 */

import { Link } from "@/components/ui/link"
import { buttonVariants } from "@/components/ui/button"

/** Records shown at first and added by one press. */
const PAGE_SIZE = 12

/** Longest list on one page. No less than the limits of active records in `src/core/limits.ts`. */
const MAX_ROWS = 2_000

/** Part of a list, ready for `slice`. */
export interface Range {
  from: number
  to: number
}

/**
 * Reads a part of a list from the address. Anything strange gives the beginning of the list, and
 * so does an old address: the list may have become shorter than the part it asks for.
 *
 * @param total - Length of the list now.
 * @param base - Records shown at first, the shortest part.
 */
export function readRange(
  value: string | string[] | undefined,
  total: number,
  base = PAGE_SIZE
): Range {
  const match = /^(?:(\d{1,7})-)?(\d{1,7})$/.exec(typeof value === "string" ? value : "")
  if (!match) return { from: 0, to: base }
  const from = Math.max(Number(match[1] ?? 1) - 1, 0)
  if (from >= total) return { from: 0, to: base }
  const size = Math.min(Math.max(Number(match[2]) - from, base), MAX_ROWS)
  return { from, to: from + size }
}

/** Writes a part of a list the way {@link readRange} reads it. */
export const writeRange = ({ from, to }: Range): string =>
  from === 0 ? String(to) : `${from + 1}-${to}`

/** The part to show after a press: a longer one, or the next one when this one is full. */
export function nextRange({ from, to }: Range, added: number, base = added): Range {
  const longest = from + MAX_ROWS
  return to < longest
    ? { from, to: Math.min(to + added, longest) }
    : { from: to, to: to + base }
}

/**
 * Links under a list. Nothing is shown when the whole list is visible.
 *
 * @param props.added - Records added by one press.
 * @param props.base - Records shown at first.
 * @param props.href - Address of the page with another part of the list.
 */
export function ShowMore({
  range,
  total,
  added = PAGE_SIZE,
  base = PAGE_SIZE,
  href,
}: {
  range: Range
  total: number
  added?: number
  base?: number
  href: (range: string) => string
}) {
  const next = nextRange(range, added, base)
  const grows = next.from === range.from
  const look = buttonVariants({ variant: "soft", className: "mt-4 w-full" })
  return (
    <>
      {range.to < total && (
        <Link href={href(writeRange(next))} scroll={!grows} className={look}>
          {grows ? "Показать ещё" : "Следующие записи"}, сейчас{" "}
          {range.from > 0 && `${range.from + 1}-`}
          {range.to} из {total}
        </Link>
      )}
      {range.from > 0 && (
        <Link href={href(String(base))} className={look}>
          К началу списка
        </Link>
      )}
    </>
  )
}
