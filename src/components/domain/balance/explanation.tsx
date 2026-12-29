/**
 * Page "How it was calculated": from expenses to a balance, step by step.
 *
 * @module components/domain/balance/explanation
 */

import { Fragment, type ReactNode } from "react"
import { Card } from "@/components/ui/card"
import { TextLink } from "@/components/ui/button"
import { List, Row, TotalRow } from "@/components/ui/list"
import {
  Table,
  TableCell,
  TableHead,
  TableRow,
  TableRowHead,
} from "@/components/ui/table"
import type { ExpenseView, GroupView } from "@/contract/views"
import type { MemberNo } from "@/core/split"
import { balanceWord } from "@/lib/format"
import { paths } from "@/lib/paths"
import { FORMS, plural } from "@/lib/plural"
import { PARTS } from "./balances"
import { Member, nameOf, Pair } from "@/components/domain/shared/member"
import { Money, SignedMoney } from "@/components/domain/shared/money"
import { splitLabel } from "@/components/domain/history/operations"

const SIGNS = ["", "−", "+", "−"]

/** The formula with the numbers of one member. */
export function Formula({ group, member }: { group: GroupView; member: MemberNo }) {
  const totals = group.state.members.find((row) => row.member === member)!
  return (
    <div className="mt-3 flex flex-col gap-1 md:flex-row md:flex-wrap md:items-stretch md:gap-2">
      {PARTS.map((part, i) => (
        <Fragment key={part.key}>
          {i > 0 && <Sign>{SIGNS[i]}</Sign>}
          <FormulaCell label={part.label}>
            <Money amount={totals[part.key]} step={group.step} />
          </FormulaCell>
        </Fragment>
      ))}
      <Sign>=</Sign>
      <FormulaCell label="Баланс" note={balanceWord(totals.balance)} strong>
        <SignedMoney amount={totals.balance} step={group.step} />
      </FormulaCell>
    </div>
  )
}

/** Operation between two numbers. */
function Sign({ children }: { children: string | undefined }) {
  return (
    <span className="self-center px-4 leading-none font-bold md:px-0" role="presentation">
      {children}
    </span>
  )
}

/** One number of the formula. On a phone the label and the number share a line. */
function FormulaCell({
  label,
  note,
  strong = false,
  children,
}: {
  label: string
  note?: string
  strong?: boolean
  children: ReactNode
}) {
  return (
    <Card
      tone={strong ? "lavender" : "soft"}
      className="flex flex-1 items-baseline justify-between gap-2 px-4 py-3 md:min-w-max md:flex-col md:justify-center md:gap-0.5"
    >
      <span className="text-sm text-accent-foreground">
        {label}
        {note && <span className="md:hidden">, {note}</span>}
      </span>
      <span className="font-bold md:text-lg">{children}</span>
      {note && (
        <span className="text-sm text-accent-foreground max-md:hidden">{note}</span>
      )}
    </Card>
  )
}

/** Names of everyone who shares an expense; exact shares when they were typed by hand. */
function Participants({ group, expense }: { group: GroupView; expense: ExpenseView }) {
  return (
    <>
      {splitLabel(expense)}:{" "}
      {expense.shares.map((share, i) => (
        <Fragment key={share.member}>
          {i > 0 && ", "}
          {nameOf(group, share.member)}
          {expense.splitMode === "manual" && (
            <>
              {" "}
              <Money amount={share.amount} step={group.step} />
            </>
          )}
        </Fragment>
      ))}
    </>
  )
}

/**
 * Active expenses with the share and the payment of one member.
 *
 * @param props.limit - Rows to show. The totals always cover all expenses.
 */
export function MemberExpenses({
  group,
  member,
  limit,
}: {
  group: GroupView
  member: MemberNo
  limit: number
}) {
  const expenses = group.expenses.filter((expense) => !expense.voided).reverse()
  const totals = group.state.members.find((row) => row.member === member)!
  const name = nameOf(group, member)
  const { step } = group
  const rows = expenses.slice(0, limit).map((expense) => ({
    expense,
    share: expense.shares.find((share) => share.member === member)?.amount ?? 0,
    paid: expense.payer === member ? expense.amount : 0,
  }))
  const all = `Всего по ${expenses.length}\u00a0${expenses.length === 1 ? "расходу" : "расходам"}`
  if (rows.length === 0)
    return (
      <p className="mt-1">
        Действующих расходов нет, поэтому «оплачено» и «доля» равны нулю.
      </p>
    )
  return (
    <>
      <Table caption={`Расходы и доли: ${name}`} className="mt-3 hidden md:table">
        <thead>
          <tr>
            <TableHead>Расход</TableHead>
            <TableHead numeric>Сумма</TableHead>
            <TableHead>Плательщик</TableHead>
            <TableHead>Как делили</TableHead>
            <TableHead numeric className="wrap-anywhere">
              Доля: {name}
            </TableHead>
            <TableHead numeric className="wrap-anywhere">
              Оплачено: {name}
            </TableHead>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ expense, share, paid }) => (
            <TableRow key={expense.id}>
              <TableRowHead>
                <TextLink href={paths.expense(group.id, expense.id)}>
                  {expense.title}
                </TextLink>
              </TableRowHead>
              <TableCell numeric>
                <Money amount={expense.amount} step={step} />
              </TableCell>
              <TableCell className="wrap-anywhere">
                <Member people={group} no={expense.payer} />
              </TableCell>
              <TableCell className="wrap-anywhere">
                <Participants group={group} expense={expense} />
              </TableCell>
              <TableCell numeric>
                <Money amount={share} step={step} />
              </TableCell>
              <TableCell numeric>
                <Money amount={paid} step={step} />
              </TableCell>
            </TableRow>
          ))}
        </tbody>
        <tfoot>
          <TableRow total>
            <TableRowHead colSpan={4}>{all}</TableRowHead>
            <TableCell numeric>
              <Money amount={totals.share} step={step} />
            </TableCell>
            <TableCell numeric>
              <Money amount={totals.paid} step={step} />
            </TableCell>
          </TableRow>
        </tfoot>
      </Table>

      <div className="md:hidden">
        <List>
          {rows.map(({ expense, share, paid }) => (
            <li key={expense.id} className="py-2.5">
              <div className="flex justify-between gap-4">
                <TextLink href={paths.expense(group.id, expense.id)} className="min-w-0">
                  {expense.title}
                </TextLink>
                <Money amount={expense.amount} step={step} className="font-semibold" />
              </div>
              <p className="text-sm text-muted-foreground">
                Плательщик: {nameOf(group, expense.payer)} ·{" "}
                <Participants group={group} expense={expense} />
              </p>
              <Row
                className="min-h-0 py-1 text-sm"
                value={<Money amount={share} step={step} />}
              >
                Доля: {name}
              </Row>
              <Row
                className="min-h-0 py-1 text-sm"
                value={<Money amount={paid} step={step} />}
              >
                Оплачено: {name}
              </Row>
            </li>
          ))}
        </List>
        <div className="flex flex-col gap-2">
          <TotalRow
            label="Всего, доля"
            value={<Money amount={totals.share} step={step} />}
          />
          <TotalRow
            label="Всего, оплачено"
            value={<Money amount={totals.paid} step={step} />}
          />
        </div>
      </div>
    </>
  )
}

/** Active transfers of one member with their signs, `limit` of them at most. */
export function MemberTransfers({
  group,
  member,
  limit,
}: {
  group: GroupView
  member: MemberNo
  limit: number
}) {
  const rows = group.transfers.filter(
    (transfer) => !transfer.voided && (transfer.from === member || transfer.to === member)
  )
  if (rows.length === 0) {
    return (
      <p className="mt-2 text-sm text-muted-foreground">
        Отмеченных переводов нет, поэтому «отправлено» и «получено» равны нулю.
      </p>
    )
  }
  return (
    <>
      <h3 className="mt-6 font-semibold">{plural(rows.length, FORMS.transfer)}</h3>
      <List>
        {rows.slice(0, limit).map((transfer) => (
          <li key={transfer.id}>
            <Row
              note={transfer.from === member ? "увеличивает баланс" : "уменьшает баланс"}
              value={
                <SignedMoney
                  amount={transfer.from === member ? transfer.amount : -transfer.amount}
                  step={group.step}
                />
              }
            >
              <Pair people={group} from={transfer.from} to={transfer.to} />
            </Row>
          </li>
        ))}
      </List>
    </>
  )
}
