"use client"
/**
 * Two refusals of the transfer dialog that need a decision: the plan has changed while the form
 * was open, or the other side has marked the same money. Nothing is saved in either case.
 *
 * @module components/domain/transfer/transfer-refusals
 */

import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import type { DuplicateTransfer } from "@/contract/result"
import type { PlanRow } from "@/core/settle"
import { formatDateTime } from "@/lib/dates"
import { formatMoney } from "@/lib/format"
import { nameOf, nameWithYou } from "@/components/domain/shared/member"
import type { TransferContext } from "./transfer-context"
import type { Sides } from "./transfer-sides"

interface RefusalProps {
  open: boolean
  onClose: () => void
  pending: boolean
  context: TransferContext
  sides: Sides
}

const namesOf = (context: TransferContext, { from, to }: Sides) =>
  `${nameOf(context, from)} → ${nameOf(context, to)}`

/**
 * The plan does not have this row any more.
 *
 * @param props.plan - Plan at the moment of the refusal.
 * @param props.onAccept - Marks the current row of the same pair.
 * @param props.onEdit - Returns to the form to state a fact, with the current row if any.
 */
export function PlanChanged({
  open,
  onClose,
  pending,
  context,
  sides,
  amount,
  plan,
  onAccept,
  onEdit,
}: RefusalProps & {
  amount: number | null
  plan: readonly PlanRow[]
  onAccept: (next: PlanRow) => void
  onEdit: (next: PlanRow | undefined) => void
}) {
  const money = (value: number) => formatMoney(value, context.step)
  const next = plan.find((row) => row.from === sides.from && row.to === sides.to)
  const names = namesOf(context, sides)
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Отметить перевод"
      locked={pending}
      footer={
        <>
          {next && (
            <Button pending={pending} onClick={() => onAccept(next)}>
              Отметить по рекомендации: {money(next.amount)}
            </Button>
          )}
          <Button variant="soft" disabled={pending} onClick={() => onEdit(next)}>
            Записать фактический перевод
          </Button>
        </>
      }
    >
      <Alert
        tone="warning"
        title={
          next
            ? `План изменился: теперь ${names} ${money(next.amount)}`
            : `План изменился: строки ${names} в нём больше нет`
        }
      >
        <p>
          Ничего не сохранено. Пока форма была открыта, в группе появилась новая запись.
          {amount !== null && ` Вы отмечали ${money(amount)}.`}
        </p>
      </Alert>
    </Dialog>
  )
}

/**
 * Somebody has already marked a transfer with the same sides and amount.
 *
 * @param props.onRepeat - Records one more: the money was really sent twice.
 */
export function DuplicateFound({
  open,
  onClose,
  pending,
  context,
  sides,
  duplicate,
  onRepeat,
}: RefusalProps & { duplicate: DuplicateTransfer; onRepeat: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Отметить перевод"
      locked={pending}
      footer={
        <>
          <Button disabled={pending} onClick={onClose}>
            Это тот же перевод
          </Button>
          <Button variant="soft" pending={pending} onClick={onRepeat}>
            Записать ещё один такой же
          </Button>
        </>
      }
    >
      <Alert tone="warning" title="Такой перевод уже отмечен">
        <p>
          {namesOf(context, sides)}, {formatMoney(duplicate.amount, context.step)}.
          Отметка: {nameWithYou(context, duplicate.author)},{" "}
          {formatDateTime(duplicate.createdAt)}.
        </p>
        <p>
          Она появилась, пока форма была открыта. Ваша отметка не сохранена, чтобы одни и
          те же деньги не посчитались дважды.
        </p>
      </Alert>
    </Dialog>
  )
}
