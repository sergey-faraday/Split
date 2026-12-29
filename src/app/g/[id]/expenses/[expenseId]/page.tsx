/**
 * `/g/[id]/expenses/[expenseId]`: one expense with its shares, versions and actions. A voided
 * version stays available and links to the current one.
 *
 * @module app/g/expenses/expense/page
 */
import { cn } from "cn"
import { notFound } from "next/navigation"
import { ConfirmButton } from "@/components/domain/shared/confirm-button"
import {
  Member,
  MemberAvatar,
  nameOf,
  nameWithYou,
} from "@/components/domain/shared/member"
import { CategoryDisc } from "@/components/domain/expense/category"
import { BigMoney, Money } from "@/components/domain/shared/money"
import { splitLabel } from "@/components/domain/history/operations"
import { RemainderNote } from "@/components/domain/expense/split-editor"
import { GroupShell } from "@/components/layout/group-shell"
import { Section } from "@/components/layout/page"
import { Alert } from "@/components/ui/alert"
import { ButtonLink, TextLink } from "@/components/ui/button"
import { List, Row, TotalRow } from "@/components/ui/list"
import { CATEGORY_LABELS } from "@/contract/categories"
import type { ExpenseView, GroupView } from "@/contract/views"
import { hasRemainder } from "@/core/split"
import { formatDate, formatDateTime } from "@/lib/dates"
import { paths } from "@/lib/paths"
import { canChangeExpense } from "@/lib/permissions"
import { voidExpense } from "@/server/actions/ledger"
import { getGroupPage, groupMetadata } from "@/server/queries"

type Props = PageProps<"/g/[id]/expenses/[expenseId]">

/** Finds the expense inside a group that the reader belongs to. */
async function load({ params }: Props) {
  const { id, expenseId } = await params
  const { group, user } = await getGroupPage(id)
  const expense = group.expenses.find((item) => item.id === expenseId) ?? notFound()
  return { group, user, expense }
}

export async function generateMetadata(props: Props) {
  return groupMetadata(props.params, (await load(props)).expense.title)
}

/** Explains why the record does not count and links to the current version. */
function VoidNote({ group, expense }: { group: GroupView; expense: ExpenseView }) {
  if (!expense.voided) return null
  const { author, at } = expense.voided
  const who = `${nameWithYou(group, author)}, ${formatDateTime(at)}`
  return (
    <Alert title={expense.replacedById ? "Расход исправлен" : "Расход отменён"}>
      <p>{who}. В расчёте эта запись не участвует.</p>
      {expense.replacedById && (
        <p>
          <TextLink href={paths.expense(group.id, expense.replacedById)}>
            Открыть новую версию
          </TextLink>
        </p>
      )}
    </Alert>
  )
}

/** Shares with a mark for those who received an indivisible step. */
function Shares({ group, expense }: { group: GroupView; expense: ExpenseView }) {
  const equal = expense.splitMode === "equal"
  const remainder =
    equal && hasRemainder(expense.amount, expense.shares.length, group.step)
  const smallest = Math.min(...expense.shares.map((share) => share.amount))
  const outside = group.members.filter(
    (member) => !expense.shares.some((share) => share.member === member.no)
  )
  return (
    <Section title="Доли участников">
      <List className="mb-2">
        {expense.shares.map((share) => (
          <li key={share.member}>
            <Row
              icon={<MemberAvatar people={group} no={share.member} />}
              note={share.member === expense.payer ? "плательщик" : undefined}
              value={<Money amount={share.amount} step={group.step} />}
              valueNote={
                remainder && share.amount > smallest
                  ? group.step === 1
                    ? "с лишней копейкой"
                    : "с лишним рублём"
                  : undefined
              }
            >
              <Member people={group} no={share.member} />
            </Row>
          </li>
        ))}
      </List>
      <TotalRow
        label="Всего"
        value={<Money amount={expense.amount} step={group.step} />}
      />
      {remainder && (
        <RemainderNote people={group} step={group.step} shares={expense.shares} />
      )}
      {outside.length > 0 && (
        <p className="mt-2 text-sm text-muted-foreground">
          Без доли: {outside.map((member) => nameOf(group, member.no)).join(", ")}.
        </p>
      )}
    </Section>
  )
}

/** Buttons for those who may change the record, an explanation for the others. */
function Actions({ group, expense }: { group: GroupView; expense: ExpenseView }) {
  if (expense.voided) return null
  const allowed = canChangeExpense(expense, group)
  const who = group.members
    .filter((member) =>
      canChangeExpense(expense, { me: member.no, isCreator: member.isCreator })
    )
    .map((member) => nameWithYou(group, member.no))
  return (
    <Section title="Действия с расходом">
      {allowed && (
        <div className="mt-3 flex flex-col gap-3 md:flex-row">
          <ButtonLink href={paths.editExpense(group.id, expense.id)} variant="soft">
            Исправить
          </ButtonLink>
          <ConfirmButton
            label="Отменить расход"
            title="Отменить расход?"
            confirm="Отменить расход"
            done="Расход отменён, балансы пересчитаны"
            destructive
            action={voidExpense}
            input={{ groupId: group.id, expenseId: expense.id }}
          >
            <p>
              «{expense.title}», <Money amount={expense.amount} step={group.step} />
            </p>
            <p>
              Балансы и план переводов изменятся. Запись останется в истории с пометкой
              «Отменён».
            </p>
          </ConfirmButton>
        </div>
      )}
      <p className="mt-2 text-sm text-muted-foreground">
        Исправить и отменить расход могут автор записи, плательщик и создатель группы:{" "}
        {who.join(", ")}.
      </p>
    </Section>
  )
}

export default async function ExpensePage(props: Props) {
  const { group, user, expense } = await load(props)
  const facts = [
    ["Плательщик", <Member key="payer" people={group} no={expense.payer} />],
    ["Деление", splitLabel(expense)],
    [
      "Запись",
      `${nameWithYou(group, expense.author)}, ${formatDateTime(expense.createdAt)}`,
    ],
  ] as const
  return (
    <GroupShell
      group={group}
      user={user}
      title={expense.title}
      back={{ href: paths.expenses(group.id), label: "история" }}
    >
      <div className="flex flex-col gap-4">
        <VoidNote group={group} expense={expense} />
        <div className="flex items-center gap-4 rounded-xl bg-lavender-soft p-5">
          <CategoryDisc id={expense.category} />
          <div className="@container min-w-0 flex-1">
            <p>
              <BigMoney
                amount={expense.amount}
                step={group.step}
                className={cn("[--largest:2.375rem]", expense.voided && "line-through")}
              />
            </p>
            <p className="mt-1 text-sm text-accent-foreground">
              {CATEGORY_LABELS[expense.category]}
              {"\u00a0· "}
              {formatDate(expense.createdAt)}
            </p>
          </div>
        </div>
        <dl className="*:not-last:border-b">
          {facts.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 text-right font-semibold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        {expense.replacesId && (
          <p>
            Это исправленная запись.{" "}
            <TextLink href={paths.expense(group.id, expense.replacesId)}>
              Что было раньше
            </TextLink>
          </p>
        )}
      </div>
      <Shares group={group} expense={expense} />
      <Actions group={group} expense={expense} />
    </GroupShell>
  )
}
