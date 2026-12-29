/**
 * `/g/[id]/expenses/[expenseId]/edit`: corrects an expense. Members without the right get the
 * same 404 as outsiders.
 *
 * @module app/g/expenses/edit/page
 */
import { notFound, redirect } from "next/navigation"
import { ExpenseForm } from "@/components/domain/expense/expense-form"
import { GroupShell } from "@/components/layout/group-shell"
import { paths } from "@/lib/paths"
import { canChangeExpense } from "@/lib/permissions"
import { getGroupPage, groupMetadata } from "@/server/queries"

export const generateMetadata = ({
  params,
}: PageProps<"/g/[id]/expenses/[expenseId]/edit">) =>
  groupMetadata(params, "Исправить расход")

export default async function EditExpensePage({
  params,
}: PageProps<"/g/[id]/expenses/[expenseId]/edit">) {
  const { id, expenseId } = await params
  const { group, user } = await getGroupPage(id)
  const { me, members } = group
  const expense = group.expenses.find((item) => item.id === expenseId) ?? notFound()
  if (!canChangeExpense(expense, group)) notFound()
  if (expense.voided) redirect(paths.expense(id, expenseId))
  return (
    <GroupShell
      group={group}
      user={user}
      title="Исправить расход"
      back={{ href: paths.expense(id, expenseId), label: expense.title }}
      width="wide"
      className="pb-0 md:pb-12"
    >
      <ExpenseForm
        groupId={group.id}
        people={{ me, members }}
        step={group.step}
        expense={expense}
      />
    </GroupShell>
  )
}
