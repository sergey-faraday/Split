"use client"
/**
 * Field for money.
 *
 * @module components/domain/shared/amount-input
 */

import { cn } from "cn"
import type { ComponentProps } from "react"
import { Input } from "@/components/ui/field"
import { STEP_KOPECK, type AmountStep } from "@/core/money"
import { readAmount } from "@/lib/amount-field"
import { formatAmountInput } from "@/lib/format"

/**
 * Text field that opens the numeric keyboard: with a separator only in groups that count kopecks.
 *
 * `large` is the main sum of a form, with the currency inside the field.
 *
 * There is no mask. The text is grouped by thousands when the person leaves the field, and wrong
 * text is kept, so it can be corrected.
 */
export function AmountInput({
  value,
  step,
  onChange,
  large = false,
  className,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
  value: string
  step: AmountStep
  onChange: (text: string) => void
  large?: boolean
}) {
  const input = (
    <Input
      inputMode={step === STEP_KOPECK ? "decimal" : "numeric"}
      autoComplete="off"
      maxLength={30}
      value={value}
      onChange={(event) => onChange(event.target.value.replace(".", ","))}
      onBlur={({ target }) => {
        // A frozen form shows what was sent: leaving the field must not count as a change.
        if (target.readOnly || target.matches(":disabled")) return
        const { amount } = readAmount(value, step, Number.MAX_SAFE_INTEGER)
        if (amount === null) return
        const tidy = formatAmountInput(amount)
        if (tidy !== value) onChange(tidy)
      }}
      className={cn(
        "tabular-nums",
        large && "h-17.5 pr-12 text-3xl font-bold tracking-tight keyboard:h-14",
        className
      )}
      {...props}
    />
  )
  if (!large) return input
  return (
    <span className="relative block">
      {input}
      <span
        aria-hidden
        className="absolute top-1/2 right-4.5 -translate-y-1/2 text-2xl font-semibold"
      >
        ₽
      </span>
    </span>
  )
}
