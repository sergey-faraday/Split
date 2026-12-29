/**
 * `/g/[id]/expenses`: history of expenses and transfers. The filter (`?show=`) and the shown part of
 * the list (`?count=`) live in the address.
 *
 * @module app/g/expenses/page
 */
import { History } from "lucide-react"
import { FilterChips } from "@/components/domain/history/filter-chips"
import {
  OperationList,
  operationsOf,
  type Operation,
} from "@/components/domain/history/operations"
import { readRange, ShowMore } from "@/components/domain/history/show-more"
import { GroupShell } from "@/components/layout/group-shell"
import { ButtonLink } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from "@/contract/categories"
import { paths } from "@/lib/paths"
import { FORMS, plural } from "@/lib/plural"
import { getGroupPage, groupMetadata } from "@/server/queries"

const FILTERS = {
  all: { label: "Все операции", test: () => true },
  expenses: { label: "Расходы", test: (item: Operation) => item.kind === "expense" },
  transfers: { label: "Переводы", test: (item: Operation) => item.kind === "transfer" },
  voided: { label: "Отменённые", test: (item: Operation) => item.record.voided !== null },
}

/** Filters of the page and, for links from the chart, active expenses of one category. */
function filterOf(show: unknown) {
  if (CATEGORY_IDS.includes(show as CategoryId)) {
    return {
      id: show as string,
      label: CATEGORY_LABELS[show as CategoryId],
      test: ({ kind, record }: Operation) =>
        kind === "expense" && record.category === show && record.voided === null,
    }
  }
  const id = typeof show === "string" && Object.hasOwn(FILTERS, show) ? show : "all"
  return { id, ...FILTERS[id as keyof typeof FILTERS] }
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/g/[id]/expenses">) {
  const { id, label } = filterOf((await searchParams).show)
  return groupMetadata(params, id === "all" ? "История" : label)
}

export default async function ExpensesPage({
  params,
  searchParams,
}: PageProps<"/g/[id]/expenses">) {
  const { group, user } = await getGroupPage((await params).id)
  const query = await searchParams
  const filter = filterOf(query.show)

  const operations = operationsOf(group)
  const shown = operations.filter(filter.test)
  const range = readRange(query.count, shown.length)
  const base = paths.expenses(group.id)
  const chips = Object.entries({ ...FILTERS, [filter.id]: filter })
    .map(([id, { label, test }]) => ({
      label,
      count: operations.filter(test).length,
      href: id === "all" ? base : `${base}?show=${id}`,
      current: id === filter.id,
    }))
    .filter((chip, i) => i === 0 || chip.count > 0 || chip.current)

  return (
    <GroupShell
      group={group}
      user={user}
      tab="expenses"
      title="История"
      note={`${group.name}\u00a0· ${plural(operations.length, FORMS.operation)}`}
      className="gap-5"
    >
      {operations.length === 0 ? (
        <Empty
          icon={History}
          title="Здесь пока пусто"
          action={
            <ButtonLink href={paths.newExpense(group.id)}>Добавить расход</ButtonLink>
          }
        >
          <p>Расходы и переводы появятся здесь после записи.</p>
        </Empty>
      ) : (
        <div>
          <FilterChips label="Что показать" chips={chips} />
          <OperationList group={group} operations={shown.slice(range.from, range.to)} />
          <ShowMore
            range={range}
            total={shown.length}
            href={(count) => `${base}?show=${filter.id}&count=${count}`}
          />
        </div>
      )}
    </GroupShell>
  )
}
