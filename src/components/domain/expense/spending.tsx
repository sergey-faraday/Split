"use client"
/**
 * Expenses by category: a ring with a legend from 768 px, a bar with the same legend on a phone.
 *
 * @module components/domain/expense/spending
 */

import { cn } from "cn"
import { ChevronRight, Plane } from "lucide-react"
import { useState } from "react"
import { Link } from "@/components/ui/link"
import { CATEGORY_LABELS, type CategoryId } from "@/contract/categories"
import type { AmountStep } from "@/core/money"
import { formatPercent } from "@/lib/format"
import { paths } from "@/lib/paths"
import { CATEGORY_ICONS, categoryColor } from "./category"
import { Money } from "@/components/domain/shared/money"

/** Sum of one category. */
export interface CategorySum {
  category: CategoryId
  amount: number
}

/** Length of the ring in its own units: percents turn into arcs without conversion. */
const RING = 100

/**
 * The chart. A hovered or focused category stands out in the ring and shows its icon in the
 * middle. A category opens its records.
 *
 * @param props.wide - Larger ring for the page about categories.
 */
export function Spending({
  groupId,
  step,
  total,
  categories,
  wide = false,
}: {
  groupId: string
  step: AmountStep
  total: number
  categories: readonly CategorySum[]
  wide?: boolean
}) {
  const [active, setActive] = useState<CategoryId | null>(null)
  const watch = (id: CategoryId) => ({
    onPointerEnter: () => setActive(id),
    onPointerLeave: () => setActive(null),
  })
  return (
    <div className="mt-3 items-center gap-3 md:grid md:grid-cols-[minmax(6rem,1fr)_minmax(11.5rem,1.35fr)] lg:gap-5">
      <div
        aria-hidden
        className="mb-2 flex h-3 gap-[3px] overflow-hidden rounded-full md:hidden"
      >
        {categories.map(({ category, amount }) => (
          <span
            key={category}
            className="min-w-[3px]"
            style={{ flex: amount, background: categoryColor(category) }}
          />
        ))}
      </div>
      <Ring {...{ total, categories, active, watch }} wide={wide} />
      <div>
        <ul className="*:not-last:border-b md:*:not-last:border-b-0">
          {categories.map(({ category, amount }) => (
            <li key={category}>
              <Link
                href={`${paths.expenses(groupId)}?show=${category}`}
                {...watch(category)}
                onFocus={() => setActive(category)}
                onBlur={() => setActive(null)}
                className={cn(
                  "group flex min-h-15 items-center gap-3 rounded-md py-2.5 transition-colors duration-(--duration-fast) md:gap-2 md:px-2",
                  active === category && (wide ? "bg-muted" : "md:bg-background/80")
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "size-3 shrink-0 rounded-full transition-transform duration-(--duration-press) ease-out md:size-2.5",
                    active === category && "scale-110"
                  )}
                  style={{ background: categoryColor(category) }}
                />
                <span className="min-w-0 flex-1 text-[0.9375rem] font-semibold">
                  {CATEGORY_LABELS[category]}
                  <span className="block text-[0.8125rem] font-normal text-accent-foreground">
                    {formatPercent(amount / total)}
                  </span>
                </span>
                <Money amount={amount} step={step} className="text-sm font-semibold" />
                <ChevronRight
                  aria-hidden
                  className="size-4 shrink-0 transition-transform duration-(--duration-press) ease-out group-hover:translate-x-[3px] md:hidden"
                />
              </Link>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-3 border-t py-3 font-semibold md:hidden">
          Всего <Money amount={total} step={step} />
        </p>
      </div>
    </div>
  )
}

/** The ring. Decorative: the legend next to it has the same numbers as text and as links. */
function Ring({
  total,
  categories,
  active,
  watch,
  wide,
}: {
  total: number
  categories: readonly CategorySum[]
  active: CategoryId | null
  watch: (id: CategoryId) => { onPointerEnter: () => void; onPointerLeave: () => void }
  wide: boolean
}) {
  const share = (amount: number) => (amount / total) * RING
  const emblem =
    "col-start-1 row-start-1 w-1/2 transition duration-(--duration-base) ease-out"
  const hidden = "scale-90 -rotate-9 opacity-0"
  return (
    <div
      aria-hidden
      className={cn(
        "relative mx-auto hidden aspect-square w-full md:block",
        wide ? "max-w-75" : "max-w-38.5"
      )}
    >
      <svg
        viewBox="0 0 200 200"
        fill="none"
        className="size-full -rotate-90 overflow-visible"
      >
        {categories.map(({ category, amount }, i) => {
          const length = share(amount)
          const start = categories
            .slice(0, i)
            .reduce((sum, item) => sum + share(item.amount), 0)
          const gap = categories.length === 1 ? 0 : Math.min(0.7, length * 0.12)
          return (
            <circle
              key={category}
              cx="100"
              cy="100"
              r="78"
              pathLength={RING}
              strokeWidth="31"
              strokeDasharray={`${length - gap} ${RING - length + gap}`}
              strokeDashoffset={-(start + gap / 2)}
              style={{ stroke: categoryColor(category) }}
              pointerEvents="visibleStroke"
              {...watch(category)}
              className={cn(
                "origin-center transition duration-(--duration-base) ease-out",
                active === category && "scale-104",
                active && active !== category && "opacity-45"
              )}
            />
          )
        })}
      </svg>
      <div className="pointer-events-none absolute inset-[24%] grid place-items-center rounded-full bg-background/80">
        <Plane className={cn(emblem, "h-auto", active && hidden)} />
        {categories.map(({ category }) => {
          const Icon = CATEGORY_ICONS[category]
          return (
            <Icon
              key={category}
              className={cn(emblem, "h-auto", active !== category && hidden)}
            />
          )
        })}
      </div>
    </div>
  )
}
