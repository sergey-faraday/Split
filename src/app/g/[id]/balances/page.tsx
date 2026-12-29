/**
 * `/g/[id]/balances`: balances of all members with their parts and a control row.
 *
 * @module app/g/balances/page
 */
import { Balances, FORMULA, SHARE_MEANING } from "@/components/domain/balance/balances"
import { HowCalculated } from "@/components/domain/balance/plan"
import { GroupShell } from "@/components/layout/group-shell"
import { ButtonLink } from "@/components/ui/button"
import { paths } from "@/lib/paths"
import { getGroupPage, groupMetadata } from "@/server/queries"

export const generateMetadata = ({ params }: PageProps<"/g/[id]/balances">) =>
  groupMetadata(params, "Балансы")

export default async function BalancesPage({ params }: PageProps<"/g/[id]/balances">) {
  const { group, user } = await getGroupPage((await params).id)
  return (
    <GroupShell
      group={group}
      user={user}
      tab="balances"
      title="Балансы"
      width="site"
      className="gap-5"
    >
      <div>
        <p className="text-sm text-muted-foreground">
          {FORMULA}. {SHARE_MEANING}. Выберите имя, чтобы проверить расчёт по операциям.
        </p>
        <Balances group={group} />
      </div>
      <HowCalculated group={group} />
      <ButtonLink href={paths.explain(group.id)} variant="soft">
        Как посчитано
      </ButtonLink>
    </GroupShell>
  )
}
