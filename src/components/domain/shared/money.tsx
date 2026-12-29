/**
 * The only component that shows money. It never wraps and never animates.
 *
 * @module components/domain/shared/money
 */

import { cn } from "cn"
import type { CSSProperties } from "react"
import type { AmountStep } from "@/core/money"
import { balanceWord, formatMoney } from "@/lib/format"

/** An amount in roubles. */
export function Money({
  amount,
  step,
  className,
}: {
  amount: number
  step: AmountStep
  className?: string
}) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      {formatMoney(amount, step)}
    </span>
  )
}

/**
 * The main sum of a page: as large as its container allows, long sums get smaller. The parent
 * needs `@container`.
 *
 * @param props.className - `[--largest:3rem]` limits the size.
 */
export function BigMoney({
  amount,
  step,
  className,
}: {
  amount: number
  step: AmountStep
  className?: string
}) {
  const text = formatMoney(amount, step)
  return (
    <span
      style={{ "--fit": `${Math.floor(155 / text.length)}cqi` } as CSSProperties}
      className={cn("block big-money whitespace-nowrap tabular-nums", className)}
    >
      {text}
    </span>
  )
}

/** A balance with its sign. The colour repeats the sign and is never the only hint. */
export function SignedMoney({
  amount,
  step,
  className,
}: {
  amount: number
  step: AmountStep
  className?: string
}) {
  return (
    <span
      className={cn(
        "whitespace-nowrap tabular-nums",
        amount > 0 && "text-positive",
        amount < 0 && "text-negative",
        className
      )}
    >
      {formatMoney(amount, step, "always")}
    </span>
  )
}

/** A balance with its sign and the word that explains it, for tables. */
export function Balance({ amount, step }: { amount: number; step: AmountStep }) {
  return (
    <>
      <SignedMoney amount={amount} step={step} className="font-semibold" />
      <span className="mt-0.5 block text-[0.8125rem] font-normal text-muted-foreground first-letter:uppercase">
        {balanceWord(amount)}
      </span>
    </>
  )
}
