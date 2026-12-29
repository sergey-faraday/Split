/**
 * How the balance of one member adds up, as a short bill: what was paid, the own part of the
 * expenses, transfers and the result. Every line names the records behind its sum.
 *
 * @module components/domain/balance/balance-breakdown
 */

import type { ReactNode } from "react"
import { TextLink } from "@/components/ui/button"
import type { GroupView } from "@/contract/views"
import type { MemberTotals } from "@/core/ledger"
import { balanceWord } from "@/lib/format"
import { paths } from "@/lib/paths"
import { nameOf } from "@/components/domain/shared/member"
import { Money, SignedMoney } from "@/components/domain/shared/money"

/** Records named under a sum; the full list is one tap away. */
const NAMED = 3

interface Source {
  id: string
  name: string
  amount: number
}

/** "Ужин 3 000 ₽, Билеты 3 000 ₽ и ещё 2" */
function Sources({ group, sources }: { group: GroupView; sources: Source[] }) {
  const hidden = sources.length - NAMED
  return (
    <>
      {sources.slice(0, NAMED).map(({ id, name, amount }, i) => (
        <span key={id}>
          {i > 0 && ", "}
          {name} <Money amount={amount} step={group.step} />
        </span>
      ))}
      {hidden > 0 && ` и\u00a0ещё\u00a0${hidden}`}
    </>
  )
}

/** One line of the bill. */
function Line({
  label,
  value,
  children,
}: {
  label: string
  value: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="min-w-0 font-semibold wrap-anywhere">
        {label}
        {children && (
          <span className="mt-0.5 block text-[0.8125rem] font-normal text-muted-foreground">
            {children}
          </span>
        )}
      </dt>
      <dd className="shrink-0 font-semibold">{value}</dd>
    </div>
  )
}

/** The bill of a member. Transfers are listed only when there are any. */
export function BalanceBreakdown({
  group,
  row,
}: {
  group: GroupView
  row: MemberTotals
}) {
  const { member } = row
  const expenses = group.expenses.filter((expense) => !expense.voided)
  const transfers = group.transfers.filter((transfer) => !transfer.voided)
  const paid = expenses
    .filter((expense) => expense.payer === member)
    .map(({ id, title, amount }) => ({ id, name: title, amount }))
  const shares = expenses.flatMap(({ id, title, shares }) =>
    shares
      .filter((share) => share.member === member)
      .map(({ amount }) => ({ id, name: title, amount }))
  )
  const sent = transfers
    .filter((transfer) => transfer.from === member)
    .map(({ id, to, amount }) => ({ id, name: nameOf(group, to), amount }))
  const received = transfers
    .filter((transfer) => transfer.to === member)
    .map(({ id, from, amount }) => ({ id, name: nameOf(group, from), amount }))

  const signed = (amount: number) => (
    <SignedMoney amount={amount} step={group.step} className="text-foreground" />
  )
  return (
    <div className="mb-3 rounded-lg bg-muted px-4 py-2 text-sm">
      <dl>
        <Line label="Оплачено за группу" value={signed(row.paid)}>
          {paid.length > 0 ? (
            <Sources group={group} sources={paid} />
          ) : (
            "Расходов с этим плательщиком нет"
          )}
        </Line>
        <Line label="Доля в расходах" value={signed(-row.share)}>
          {shares.length > 0 ? (
            <Sources group={group} sources={shares} />
          ) : (
            "В расходах не участвует"
          )}
        </Line>
        {sent.length > 0 && (
          <Line label="Отправлено переводом" value={signed(row.sent)}>
            <Sources group={group} sources={sent} />
          </Line>
        )}
        {received.length > 0 && (
          <Line label="Получено переводом" value={signed(-row.received)}>
            <Sources group={group} sources={received} />
          </Line>
        )}
        <div className="mt-1 border-t border-input/40 pt-1">
          <Line
            label={`Баланс: ${balanceWord(row.balance)}`}
            value={<SignedMoney amount={row.balance} step={group.step} />}
          />
        </div>
      </dl>
      <TextLink
        href={paths.explain(group.id, member)}
        className="flex min-h-11 w-fit items-center"
      >
        Подробный расчёт
      </TextLink>
    </div>
  )
}
