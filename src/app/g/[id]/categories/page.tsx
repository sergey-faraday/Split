/**
 * `/g/[id]/categories`: expenses of a group by category. A category opens its records.
 *
 * @module app/g/categories/page
 */
import { ChartPie } from "lucide-react"
import { Spending, type CategorySum } from "@/components/domain/expense/spending"
import { GroupShell } from "@/components/layout/group-shell"
import { ButtonLink } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { formatMoney } from "@/lib/format"
import { paths } from "@/lib/paths"
import { getGroupPage, groupMetadata } from "@/server/queries"

export const generateMetadata = ({ params }: PageProps<"/g/[id]/categories">) =>
  groupMetadata(params, "Категории")

export default async function CategoriesPage({
  params,
}: PageProps<"/g/[id]/categories">) {
  const { group, user } = await getGroupPage((await params).id)
  const { total, categories } = group.state
  return (
    <GroupShell group={group} user={user} title="Категории" width="medium">
      {total === 0 ? (
        <Empty
          icon={ChartPie}
          title={
            group.expenses.length > 0 ? "Действующих расходов нет" : "Расходов пока нет"
          }
          action={
            <ButtonLink href={paths.newExpense(group.id)}>Добавить расход</ButtonLink>
          }
        >
          <p>Здесь будет разбивка по категориям.</p>
        </Empty>
      ) : (
        <div>
          <p className="text-muted-foreground">
            Общие расходы {formatMoney(total, group.step)}. Переводы и отменённые записи
            сюда не входят.
          </p>
          <Spending
            wide
            groupId={group.id}
            step={group.step}
            total={total}
            categories={categories as CategorySum[]}
          />
        </div>
      )}
    </GroupShell>
  )
}
