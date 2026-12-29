"use client"
/**
 * Panel at the bottom of the expense form: what is assigned and the "save" button.
 *
 * @module components/domain/expense/expense-panel
 */

import type { ReactNode } from "react"
import { Button, TextLink } from "@/components/ui/button"
import { FieldError } from "@/components/ui/field"
import type { AmountStep } from "@/core/money"
import { formatNumber } from "@/lib/format"
import type { DraftCheck } from "./expense-draft"
import { Money } from "@/components/domain/shared/money"
import { SHARES_ERROR_ID } from "./split-editor"

/**
 * Stays above the keyboard while a field is being filled. With the keyboard open it folds into
 * one line, so the field, the remainder and the button are visible together.
 */
export function ExpensePanel({
  step,
  check,
  manual,
  error,
  label,
  pending,
  lost,
  cancelHref,
  children,
}: {
  step: AmountStep
  check: DraftCheck
  manual: boolean
  error?: string
  label: string
  pending: boolean
  lost: boolean
  cancelHref: string
  children?: ReactNode
}) {
  const amount = check.amount ?? 0
  const { assigned } = check
  const left = amount - (assigned ?? 0)
  return (
    <div
      data-slot="form-panel"
      className="sticky bottom-(--keyboard-inset) z-10 -mx-4 flex flex-col gap-3 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static md:mx-0 md:border-t-0 md:p-0 keyboard:flex-row keyboard:items-center keyboard:py-2"
    >
      <div className="min-w-0 rounded-lg bg-muted px-4 py-3 text-sm md:p-4.5 keyboard:flex-1 keyboard:bg-transparent keyboard:p-0">
        {assigned === null ? (
          <p className="font-semibold">
            Исправьте долю<span className="keyboard:hidden">, и посчитаем остаток</span>
          </p>
        ) : (
          <p className="flex justify-between gap-4 text-muted-foreground keyboard:hidden">
            <span>Распределено</span>
            <span className="tabular-nums">
              {formatNumber(assigned, step)} из <Money amount={amount} step={step} />
            </span>
          </p>
        )}
        {manual && assigned !== null && (
          <p className="flex justify-between gap-4 font-semibold keyboard:block">
            <span className="keyboard:block keyboard:text-sm keyboard:font-normal">
              {left < 0 ? (
                "Лишнее"
              ) : (
                <>
                  Осталось<span className="keyboard:hidden"> распределить</span>
                </>
              )}
            </span>
            <Money amount={Math.abs(left)} step={step} />
          </p>
        )}
        {!manual && (
          <p className="hidden font-semibold keyboard:block">
            <Money amount={amount} step={step} />
          </p>
        )}
      </div>
      <div className="empty:hidden keyboard:hidden">
        {error && <FieldError id={SHARES_ERROR_ID}>{error}</FieldError>}
        {children}
      </div>
      <Button type="submit" pending={pending} className="keyboard:h-11">
        {label}
      </Button>
      {/* While the request is on its way there is nothing to cancel: the link would only hide it. */}
      <div className="-my-1 hidden min-h-11 items-center self-center text-sm md:flex">
        {!pending && (
          <TextLink href={cancelHref}>{lost ? "Уйти без проверки" : "Отмена"}</TextLink>
        )}
      </div>
    </div>
  )
}
