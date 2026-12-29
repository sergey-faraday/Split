/**
 * `/g/[id]/explain?member=&count=&debts=`: how the balance of a member and the plan were
 * calculated, from single expenses to the comparison with direct debts. `count` and `debts` are
 * the shown parts of the two lists, see `readRange`.
 *
 * @module app/g/explain/page
 */
import { Balances, FORMULA } from "@/components/domain/balance/balances"
import {
  Formula,
  MemberExpenses,
  MemberTransfers,
} from "@/components/domain/balance/explanation"
import { MemberPicker } from "@/components/domain/balance/member-picker"
import { debtsOf, WHY_ID, whyTitle } from "@/components/domain/balance/plan"
import { readRange, ShowMore, writeRange } from "@/components/domain/history/show-more"
import { DEBTS_SHOWN, WhyPlan } from "@/components/domain/balance/why-plan"
import { GroupShell } from "@/components/layout/group-shell"
import { Section } from "@/components/layout/page"
import { paths } from "@/lib/paths"
import { getGroupPage, groupMetadata } from "@/server/queries"

export const generateMetadata = ({ params }: PageProps<"/g/[id]/explain">) =>
  groupMetadata(params, "Как посчитано")

export default async function ExplainPage({
  params,
  searchParams,
}: PageProps<"/g/[id]/explain">) {
  const { group, user } = await getGroupPage((await params).id)
  const query = await searchParams
  const asked = Number(query.member)
  const member = group.members.some((item) => item.no === asked) ? asked : group.me
  // One link extends both lists, so it counts the longer one.
  const longest = Math.max(
    group.expenses.filter((expense) => !expense.voided).length,
    group.transfers.filter(
      ({ voided, from, to }) => !voided && (from === member || to === member)
    ).length
  )
  const allDebts = debtsOf(group).length
  // Active records fit into one part of a list, so this one always starts at the beginning.
  const shown = { ...readRange(query.count, longest), from: 0 }
  const debts = readRange(query.debts, allDebts, DEBTS_SHOWN)
  /** The same page with another part of one of the lists. */
  const withParts = (count: string, debtsPart: string) =>
    `${paths.explain(group.id, member)}&count=${count}&debts=${debtsPart}`
  return (
    <GroupShell
      group={group}
      user={user}
      title="Как посчитано"
      width="wide"
      className="gap-9"
    >
      <Section title="Баланс участника">
        <MemberPicker
          groupId={group.id}
          me={group.me}
          members={group.members}
          member={member}
        />
        <Formula group={group} member={member} />
        <p className="mt-2 text-sm text-muted-foreground">{FORMULA}</p>
      </Section>
      <Section title="Из каких расходов сложились суммы">
        <MemberExpenses group={group} member={member} limit={shown.to} />
        <MemberTransfers group={group} member={member} limit={shown.to} />
        <ShowMore
          range={shown}
          total={longest}
          href={(count) => withParts(count, writeRange(debts))}
        />
      </Section>
      <Section title="Все участники">
        <Balances group={group} />
      </Section>
      {(group.state.plan.length > 0 || allDebts > 0) && (
        <div id={WHY_ID}>
          <Section title={whyTitle(group)}>
            <WhyPlan
              group={group}
              range={debts}
              debtsHref={(part) => withParts(writeRange(shown), part)}
            />
          </Section>
        </div>
      )}
    </GroupShell>
  )
}
