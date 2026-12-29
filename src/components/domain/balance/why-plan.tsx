/**
 * Proof that the short plan is right: debts of every expense next to the plan, and the same
 * result for every member.
 *
 * @module components/domain/balance/why-plan
 */

import type { ReactNode } from "react"
import { Card } from "@/components/ui/card"
import { List, Row } from "@/components/ui/list"
import {
  Table,
  TableCell,
  TableHead,
  TableRow,
  TableRowHead,
} from "@/components/ui/table"
import type { GroupView } from "@/contract/views"
import { directTotals, type DirectTotals } from "@/core/explain"
import type { AmountStep } from "@/core/money"
import { FORMS, plural } from "@/lib/plural"
import { Member, Pair } from "@/components/domain/shared/member"
import { Money, SignedMoney } from "@/components/domain/shared/money"
import { debtsOf } from "./plan"
import { ShowMore, type Range } from "@/components/domain/history/show-more"

/** Direct debts shown at first and added by one press. The totals always cover all of them. */
export const DEBTS_SHOWN = 8
const DEBTS_ADDED = 100

/**
 * Comparison of paying every debt separately and paying by the plan.
 *
 * @param props.range - Direct debts to show.
 * @param props.debtsHref - Address of the page with another part of them.
 */
export function WhyPlan({
  group,
  range,
  debtsHref,
}: {
  group: GroupView
  range: Range
  debtsHref: (range: string) => string
}) {
  const { step } = group
  const { plan } = group.state
  const debts = debtsOf(group)
  const members = group.members.map((member) => member.no)
  const hasTransfers = group.transfers.some((transfer) => !transfer.voided)
  const add = (rows: readonly { amount: number }[]) =>
    rows.reduce((total, row) => total + row.amount, 0)
  const totals = directTotals(members, debts)
  return (
    <>
      <p className="mt-1">
        План строится по балансам всей группы, а не по каждому расходу. Встречные долги
        гасят друг друга.
      </p>
      <div className="mt-3 grid items-start gap-3 md:grid-cols-2 md:gap-6">
        <Side
          title="Без упрощения: долг по каждому расходу отдельно"
          count={debts.length}
          sum={add(debts)}
          step={step}
        >
          {debts.length === 0 && (
            <p className="py-3 text-sm">Действующие расходы никому не создают долгов.</p>
          )}
          <List className="wrap-anywhere">
            {debts.slice(range.from, range.to).map((debt) => (
              <li key={`${debt.expense.id}-${debt.from}`}>
                <Row
                  note={`за «${debt.expense.title}»`}
                  value={<Money amount={debt.amount} step={step} />}
                >
                  <Pair people={group} from={debt.from} to={debt.to} />
                </Row>
              </li>
            ))}
          </List>
          <div className="mb-3 empty:hidden">
            <ShowMore
              range={range}
              total={debts.length}
              added={DEBTS_ADDED}
              base={DEBTS_SHOWN}
              href={debtsHref}
            />
          </div>
        </Side>
        <Side
          title="С упрощением: по балансам группы"
          count={plan.length}
          sum={add(plan)}
          step={step}
          strong
        >
          {plan.length === 0 && (
            <p className="py-3 text-sm">
              Платить больше не нужно: баланс каждого участника равен нулю.
            </p>
          )}
          <List className="wrap-anywhere">
            {plan.map((row) => (
              <li key={`${row.from}-${row.to}`}>
                <Row value={<Money amount={row.amount} step={step} />}>
                  <Pair people={group} from={row.from} to={row.to} />
                </Row>
              </li>
            ))}
          </List>
        </Side>
      </div>

      <h3 className="mt-6 font-semibold">Проверка: итог у каждого одинаковый</h3>
      <TotalsList group={group} totals={totals} />
      <Table
        caption="Долги по расходам и итог каждого участника"
        className="mt-1 hidden md:table"
      >
        <thead>
          <tr>
            <TableHead>Участник</TableHead>
            <TableHead numeric>Получает</TableHead>
            <TableHead numeric>Отдаёт</TableHead>
            <TableHead numeric>Итог</TableHead>
          </tr>
        </thead>
        <tbody>
          {totals.map((row) => (
            <TableRow key={row.member}>
              <TableRowHead>
                <Member people={group} no={row.member} />
              </TableRowHead>
              <TableCell numeric>
                <Money amount={row.receives} step={step} />
              </TableCell>
              <TableCell numeric>
                <Money amount={row.gives} step={step} />
              </TableCell>
              <TableCell numeric>
                <SignedMoney
                  amount={row.receives - row.gives}
                  step={step}
                  className="font-semibold"
                />
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </Table>
      <p className="mt-2 text-sm text-muted-foreground">
        «Получает минус отдаёт» по отдельным долгам равно «оплачено минус доля».
        {!hasTransfers &&
          (plan.length < debts.length
            ? " Это и есть баланс участника: план приводит всех к тому же результату меньшим числом переводов."
            : ` Это и есть баланс участника. Встречных долгов нет, поэтому в плане столько же переводов: ${plan.length}.`)}
        {hasTransfers &&
          ` Таблица считает только расходы, без отмеченных переводов. ${
            plan.length === 0
              ? "Переводы закрыли эти долги, поэтому план пуст."
              : "В балансах переводы уже учтены, поэтому в плане только неоплаченные долги."
          }`}
      </p>
    </>
  )
}

/** The same check on a phone: three sums in a row do not fit there. */
function TotalsList({
  group,
  totals,
}: {
  group: GroupView
  totals: readonly DirectTotals[]
}) {
  const { step } = group
  return (
    <List className="md:hidden">
      {totals.map(({ member, receives, gives }) => (
        <li key={member} className="py-3">
          <p className="font-semibold wrap-anywhere">
            <Member people={group} no={member} />
          </p>
          <dl className="mt-1 text-sm *:flex *:justify-between *:gap-4 *:py-0.5">
            <div>
              <dt className="text-muted-foreground">Получает</dt>
              <dd>
                <Money amount={receives} step={step} />
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Отдаёт</dt>
              <dd>
                <Money amount={gives} step={step} />
              </dd>
            </div>
            <div className="font-semibold">
              <dt>Итог</dt>
              <dd>
                <SignedMoney amount={receives - gives} step={step} />
              </dd>
            </div>
          </dl>
        </li>
      ))}
    </List>
  )
}

/** One side of the comparison. */
function Side({
  title,
  count,
  sum,
  step,
  strong = false,
  children,
}: {
  title: string
  count: number
  sum: number
  step: AmountStep
  strong?: boolean
  children: ReactNode
}) {
  return (
    <Card tone={strong ? "lavender" : "soft"}>
      <h3 className="leading-tight font-semibold">{title}</h3>
      {children}
      <p className="mt-1 flex justify-between gap-4 border-t border-foreground/20 pt-3 font-semibold">
        {plural(count, FORMS.transfer)}
        <Money amount={sum} step={step} />
      </p>
    </Card>
  )
}
