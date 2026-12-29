"use client"
/**
 * What a transfer will change, shown before it is saved.
 *
 * @module components/domain/transfer/transfer-preview
 */

import { Alert } from "@/components/ui/alert"
import { Card } from "@/components/ui/card"
import { applyTransfer, type LedgerTransfer } from "@/core/ledger"
import type { MemberNo } from "@/core/split"
import { formatDateTime } from "@/lib/dates"
import { balanceWord, formatMoney } from "@/lib/format"
import { Arrow, Member, nameOf } from "@/components/domain/shared/member"
import { SignedMoney } from "@/components/domain/shared/money"
import { balanceMap, excessOf, type TransferContext } from "./transfer-context"

/** Balances of both sides before and after. */
export function TransferPreview({
  context,
  transfer,
}: {
  context: TransferContext
  transfer: LedgerTransfer
}) {
  const { step } = context
  const before = balanceMap(context)
  const after = applyTransfer(before, transfer)
  const line = (no: MemberNo) => (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5">
      <span className="min-w-0">
        <Member people={context} no={no} />
      </span>
      <span className="ml-auto text-right">
        <SignedMoney amount={before.get(no)!} step={step} className="text-foreground" />{" "}
        <span aria-hidden>→</span>
        <span className="sr-only">, станет </span>{" "}
        <SignedMoney amount={after.get(no)!} step={step} className="font-semibold" />,{" "}
        {balanceWord(after.get(no)!)}
      </span>
    </li>
  )
  const settled = [...after.values()].every((balance) => balance === 0)
  return (
    <Card className="text-sm keyboard:hidden">
      <h3 className="font-semibold">Что изменится</h3>
      <ul className="mt-1">
        {line(transfer.from)}
        {line(transfer.to)}
      </ul>
      <p className="mt-2 text-muted-foreground">
        {context.members.length > 2 && "У остальных балансы не изменятся. "}
        Сумма расходов группы останется {formatMoney(context.total, step)}: перевод не
        расход.{" "}
        {settled
          ? "План переводов станет пустым: все в расчёте."
          : "План переводов будет пересчитан."}
      </p>
    </Card>
  )
}

/** Notes about an unusual transfer. They never forbid it: the person knows the facts better. */
export function TransferWarnings({
  context,
  transfer,
}: {
  context: TransferContext
  transfer: LedgerTransfer
}) {
  const { step } = context
  const excess = excessOf(context, transfer)
  const same = context.recent.find(
    (item) =>
      item.from === transfer.from &&
      item.to === transfer.to &&
      item.amount === transfer.amount
  )
  return (
    <>
      {same && (
        <Alert tone="warning" title="Такой перевод уже отмечен">
          <p>
            {nameOf(context, same.from)} <Arrow /> {nameOf(context, same.to)},{" "}
            {formatMoney(same.amount, step)}, отметка {formatDateTime(same.createdAt)}.
            Если это второй перевод на ту же сумму, запишите его. Если тот же самый,
            закройте форму.
          </p>
        </Alert>
      )}
      {excess > 0 && (
        <Alert tone="warning" title={`Это на ${formatMoney(excess, step)} больше долга`}>
          <p>
            После отметки пересчитаем долги всей группы. Получатель следующего перевода
            может измениться.
          </p>
        </Alert>
      )}
    </>
  )
}
