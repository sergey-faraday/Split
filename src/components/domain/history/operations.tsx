/**
 * History of a group: expenses and transfers in one list.
 *
 * @module components/domain/history/operations
 */

import { cn } from "cn"
import { ArrowLeftRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Disc } from "@/components/ui/disc"
import { LinkRow, List, Row } from "@/components/ui/list"
import { CATEGORY_LABELS } from "@/contract/categories"
import type { ExpenseView, GroupView, TransferView } from "@/contract/views"
import { formatDate } from "@/lib/dates"
import { paths } from "@/lib/paths"
import { canVoidTransfer } from "@/lib/permissions"
import { voidTransfer } from "@/server/actions/ledger"
import { CategoryDisc } from "@/components/domain/expense/category"
import { ConfirmButton } from "@/components/domain/shared/confirm-button"
import { nameOf, nameWithYou, Pair } from "@/components/domain/shared/member"
import { Money } from "@/components/domain/shared/money"

/** A record of the history. */
export type Operation =
  { kind: "expense"; record: ExpenseView } | { kind: "transfer"; record: TransferView }

/** Expenses and transfers together, newest first. */
export function operationsOf(group: GroupView): Operation[] {
  return [
    ...group.expenses.map((record) => ({ kind: "expense", record }) as const),
    ...group.transfers.map((record) => ({ kind: "transfer", record }) as const),
  ].sort((a, b) => {
    const [first, second] = [a.record.createdAt, b.record.createdAt]
    // Records of one moment keep the order of the database.
    return first === second ? 0 : first < second ? 1 : -1
  })
}

/** "поровну на 2" or "вручную на 3". */
export function splitLabel(expense: ExpenseView): string {
  const way = expense.splitMode === "equal" ? "поровну" : "вручную"
  return `${way} на\u00a0${expense.shares.length}`
}

/** Mark of a record that no longer takes part in the calculation. */
function voidLabel(operation: Operation): string | null {
  if (!operation.record.voided) return null
  return operation.kind === "expense" && operation.record.replacedById
    ? "Исправлен"
    : "Отменён"
}

/** Amount of a record; struck through when it does not count. */
function RecordSum({ group, operation }: { group: GroupView; operation: Operation }) {
  const { amount, voided } = operation.record
  return (
    <Money
      amount={amount}
      step={group.step}
      className={cn("font-semibold", voided && "text-muted-foreground line-through")}
    />
  )
}

interface RowProps {
  group: GroupView
  /** Only the essentials: for the overview of a group. */
  short: boolean
}

/** Row of an expense. Opens its page. */
function ExpenseRow({ group, expense, short }: RowProps & { expense: ExpenseView }) {
  const operation = { kind: "expense", record: expense } as const
  const label = voidLabel(operation)
  const share = expense.shares.find((item) => item.member === group.me)
  return (
    <LinkRow
      href={paths.expense(group.id, expense.id)}
      chevron={false}
      icon={<CategoryDisc id={expense.category} />}
      note={
        <>
          {CATEGORY_LABELS[expense.category]}
          {"\u00a0· "}
          <span className="sr-only">плательщик </span>
          {nameOf(group, expense.payer)}
          {!short && `\u00a0· ${splitLabel(expense)}`}
          {!short && !label && (
            <span className="block">
              {share ? (
                <>
                  Ваша доля <Money amount={share.amount} step={group.step} />
                </>
              ) : (
                "Вы не участвуете"
              )}
            </span>
          )}
        </>
      }
      value={<RecordSum group={group} operation={operation} />}
      valueNote={formatDate(expense.createdAt)}
    >
      <span className={cn("font-semibold", label && "text-muted-foreground")}>
        {expense.title}
      </span>{" "}
      {label && <Badge>{label}</Badge>}
    </LinkRow>
  )
}

/** Row of a transfer with the way to void it. */
function TransferRow({ group, transfer, short }: RowProps & { transfer: TransferView }) {
  const operation = { kind: "transfer", record: transfer } as const
  const label = voidLabel(operation)
  const canVoid = !short && !transfer.voided && canVoidTransfer(transfer, group)
  const names = `${nameOf(group, transfer.from)} → ${nameOf(group, transfer.to)}`
  return (
    <Row
      icon={
        <Disc tone="lime">
          <ArrowLeftRight />
        </Disc>
      }
      valueNote={formatDate(transfer.createdAt)}
      note={
        <>
          Перевод{"\u00a0"}· отметка: {nameWithYou(group, transfer.author)}
          {transfer.voided &&
            `\u00a0· отмена: ${nameWithYou(group, transfer.voided.author)}, ${formatDate(transfer.voided.at)}`}
          {canVoid && (
            <span className="block pt-1">
              <ConfirmButton
                look="link"
                label={
                  <>
                    Отменить отметку<span className="sr-only">: {names}</span>
                  </>
                }
                title="Отменить отметку перевода?"
                confirm="Отменить отметку"
                done="Отметка отменена, балансы пересчитаны"
                destructive
                action={voidTransfer}
                input={{ groupId: group.id, transferId: transfer.id }}
              >
                <p>
                  {names}, <Money amount={transfer.amount} step={group.step} />
                </p>
                <p>
                  Долг вернётся, план переводов будет пересчитан. Запись останется в
                  истории с пометкой «Отменён».
                </p>
              </ConfirmButton>
            </span>
          )}
        </>
      }
      value={<RecordSum group={group} operation={operation} />}
    >
      <span className={cn("font-semibold", label && "text-muted-foreground")}>
        <Pair people={group} from={transfer.from} to={transfer.to} plain />
      </span>{" "}
      {label && <Badge>{label}</Badge>}
    </Row>
  )
}

/** Rows of the history. */
export function OperationList({
  group,
  operations,
  short = false,
}: {
  group: GroupView
  operations: readonly Operation[]
  short?: boolean
}) {
  return (
    <List>
      {operations.map((operation) => (
        <li key={operation.record.id}>
          {operation.kind === "expense" ? (
            <ExpenseRow group={group} short={short} expense={operation.record} />
          ) : (
            <TransferRow group={group} short={short} transfer={operation.record} />
          )}
        </li>
      ))}
    </List>
  )
}
