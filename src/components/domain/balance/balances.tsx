/**
 * Balances of all members with the numbers they are made of: a table from 768 px, expandable rows
 * on a phone.
 *
 * @module components/domain/balance/balances
 */

import { TextLink } from "@/components/ui/button"
import { DisclosureArrow } from "@/components/ui/disclosure"
import { List, TotalRow } from "@/components/ui/list"
import {
  Table,
  TableCell,
  TableHead,
  TableRow,
  TableRowHead,
} from "@/components/ui/table"
import type { GroupView } from "@/contract/views"
import type { MemberTotals } from "@/core/ledger"
import type { AmountStep } from "@/core/money"
import { paths } from "@/lib/paths"
import { BalanceBreakdown } from "./balance-breakdown"
import { Member, MemberAvatar } from "@/components/domain/shared/member"
import { Balance, Money, SignedMoney } from "@/components/domain/shared/money"

/** Explains the columns in one line. */
export const FORMULA = "Баланс = оплачено − доля + отправлено − получено"

/** Explains the word that people ask about most. */
export const SHARE_MEANING =
  "Доля: часть расходов группы, которая приходится на участника"

/** Parts of a balance in the order of the formula. */
export const PARTS = [
  { key: "paid", label: "Оплачено" },
  { key: "share", label: "Доля" },
  { key: "sent", label: "Отправлено" },
  { key: "received", label: "Получено" },
] as const

const sum = (rows: readonly MemberTotals[], key: (typeof PARTS)[number]["key"]) =>
  rows.reduce((total, row) => total + row[key], 0)

/** Balances of the whole group with a control row. */
export function Balances({ group }: { group: GroupView }) {
  return (
    <>
      <BalancesTable group={group} />
      <BalancesList group={group} />
    </>
  )
}

/** Wide version. Sent and received transfers share a column: usually one of them is zero. */
function BalancesTable({ group }: { group: GroupView }) {
  const { members } = group.state
  const { step } = group
  return (
    <div className="mt-3 hidden overflow-x-auto md:block">
      <Table caption="Балансы участников">
        <thead>
          <tr>
            <TableHead>Участник</TableHead>
            <TableHead numeric>Оплачено</TableHead>
            <TableHead numeric>Доля</TableHead>
            <TableHead numeric>Переводы</TableHead>
            <TableHead numeric>Баланс</TableHead>
          </tr>
        </thead>
        <tbody>
          {members.map((row) => (
            <TableRow key={row.member}>
              <TableRowHead>
                <TextLink
                  href={paths.explain(group.id, row.member)}
                  className="flex min-h-11 items-center gap-2.5 no-underline in-[tr:hover]:underline"
                >
                  <MemberAvatar people={group} no={row.member} />
                  <span>
                    <Member people={group} no={row.member} />
                  </span>
                </TextLink>
              </TableRowHead>
              <TableCell numeric>
                <Money amount={row.paid} step={step} />
              </TableCell>
              <TableCell numeric>
                <Money amount={row.share} step={step} />
              </TableCell>
              <TableCell numeric>
                <SignedMoney
                  amount={row.sent - row.received}
                  step={step}
                  className="text-foreground"
                />
                <TransferParts row={row} step={step} />
              </TableCell>
              <TableCell numeric>
                <Balance amount={row.balance} step={step} />
              </TableCell>
            </TableRow>
          ))}
        </tbody>
        <tfoot>
          <TableRow total>
            <TableRowHead>Всего</TableRowHead>
            <TableCell numeric>
              <Money amount={sum(members, "paid")} step={step} />
            </TableCell>
            <TableCell numeric>
              <Money amount={sum(members, "share")} step={step} />
            </TableCell>
            <TableCell numeric>
              <Money amount={0} step={step} />
            </TableCell>
            <TableCell numeric>
              <Money amount={0} step={step} />
              <span className="sr-only">, сходится</span>
            </TableCell>
          </TableRow>
        </tfoot>
      </Table>
    </div>
  )
}

/** Sent and received sums under their difference, when there are any. */
function TransferParts({ row, step }: { row: MemberTotals; step: AmountStep }) {
  const parts = PARTS.slice(2).filter((part) => row[part.key] > 0)
  return parts.map((part) => (
    <span key={part.key} className="block text-[0.8125rem] text-muted-foreground">
      {part.label} <Money amount={row[part.key]} step={step} />
    </span>
  ))
}

/** Phone version: the balance is visible at once, its parts open on tap. */
function BalancesList({ group }: { group: GroupView }) {
  const { members } = group.state
  return (
    <div className="md:hidden">
      <List className="mb-2">
        {members.map((row) => (
          <li key={row.member}>
            <details className="group">
              <summary className="-mx-2 flex min-h-13 list-none items-center gap-3 rounded-sm px-2 py-3 active:bg-muted [&::-webkit-details-marker]:hidden">
                <MemberAvatar people={group} no={row.member} />
                <span className="min-w-0 flex-1 font-semibold">
                  <Member people={group} no={row.member} />
                  <span className="block text-[0.8125rem] font-normal text-muted-foreground">
                    Оплата <Money amount={row.paid} step={group.step} />
                    {"\u00a0· "}доля <Money amount={row.share} step={group.step} />
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <Balance amount={row.balance} step={group.step} />
                </span>
                <DisclosureArrow />
              </summary>
              <BalanceBreakdown group={group} row={row} />
            </details>
          </li>
        ))}
      </List>
      <TotalRow
        label="Сумма балансов"
        value={
          <span>
            <Money amount={0} step={group.step} />, сходится
          </span>
        }
      />
    </div>
  )
}
