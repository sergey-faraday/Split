/**
 * `/g/[id]/expenses/new`: adds an expense.
 *
 * @module app/g/expenses/new/page
 */
import { ExpenseForm } from "@/components/domain/expense/expense-form"
import { GroupShell } from "@/components/layout/group-shell"
import { paths } from "@/lib/paths"
import { getGroupPage, groupMetadata } from "@/server/queries"

export const generateMetadata = ({ params }: PageProps<"/g/[id]/expenses/new">) =>
  groupMetadata(params, "Новый расход")

export default async function NewExpensePage({
  params,
}: PageProps<"/g/[id]/expenses/new">) {
  const { group, user } = await getGroupPage((await params).id)
  const { me, members } = group
  return (
    <GroupShell
      group={group}
      user={user}
      title="Новый расход"
      back={{ href: paths.group(group.id), label: group.name }}
      width="wide"
      className="pb-0 md:pb-12"
    >
      <ExpenseForm groupId={group.id} people={{ me, members }} step={group.step} />
    </GroupShell>
  )
}
