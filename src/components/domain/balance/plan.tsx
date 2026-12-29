/**
 * Settlement plan of the group and the short explanation of it.
 *
 * @module components/domain/balance/plan
 */

import { TextLink } from "@/components/ui/button"
import { Disclosure } from "@/components/ui/disclosure"
import type { GroupView } from "@/contract/views"
import { directDebts } from "@/core/explain"
import { paths } from "@/lib/paths"
import { FORMS, numberWord, plural, pluralForm } from "@/lib/plural"
import type { MemberNo } from "@/core/split"
import { Pair } from "@/components/domain/shared/member"
import { Money } from "@/components/domain/shared/money"

/** Direct debts shown in the short explanation. All of them are on the page behind the link. */
const DEBTS_SHOWN = 6

/** Anchor of the block that explains the number of transfers. */
export const WHY_ID = "why"

const add = (rows: readonly { amount: number }[]) =>
  rows.reduce((total, row) => total + row.amount, 0)

/** Debts that every active expense creates on its own, in the order of the expenses. */
export const debtsOf = (group: GroupView) =>
  directDebts(group.expenses.filter((expense) => !expense.voided).reverse())

/** "Почему один перевод, а не три", or a plain title when there is nothing to compare. */
export function whyTitle(group: GroupView): string {
  const planned = group.state.plan.length
  if (planned === 0) return "Почему переводить больше не нужно"
  const direct = debtsOf(group).length
  return direct > planned
    ? `Почему ${numberWord(planned)} ${pluralForm(planned, FORMS.transfer)}, а не ${numberWord(direct)}`
    : "Как получился план"
}

/** Lines "Дима → Петя, 2 000 ₽" inside a grey block. */
function Transfers({
  group,
  rows,
}: {
  group: GroupView
  rows: readonly { from: MemberNo; to: MemberNo; amount: number }[]
}) {
  return (
    <ul className="my-2">
      {rows.map((row, i) => (
        <li key={i} className="flex items-baseline justify-between gap-4 py-1.5">
          <span className="min-w-0 wrap-anywhere">
            <Pair people={group} from={row.from} to={row.to} plain />
          </span>
          <Money amount={row.amount} step={group.step} className="font-semibold" />
        </li>
      ))}
    </ul>
  )
}

/** Transfers of the whole group. Hidden when the reader's own block already shows all of them. */
export function Plan({ group }: { group: GroupView }) {
  const { plan } = group.state
  if (plan.every((row) => row.from === group.me || row.to === group.me)) return null
  return (
    <Disclosure
      title={`Все переводы группы: ${plan.length}`}
      note="Отметить перевод может отправитель или получатель"
    >
      <Transfers group={group} rows={plan} />
    </Disclosure>
  )
}

/** Debts of single expenses, then what is left of them after netting. */
export function HowCalculated({ group }: { group: GroupView }) {
  const { step } = group
  const { plan } = group.state
  const debts = debtsOf(group)
  if (debts.length === 0) return null
  const hidden = debts.length - DEBTS_SHOWN
  return (
    <Disclosure
      title="Как получился расчёт"
      note={`${plural(debts.length, FORMS.transfer)} по расходам, ${plan.length} после зачёта`}
    >
      <p>
        Если платить по каждому расходу отдельно, нужно сделать{" "}
        {plural(debts.length, FORMS.transfer)} на{" "}
        <Money amount={add(debts)} step={step} />.
      </p>
      <Transfers group={group} rows={debts.slice(0, DEBTS_SHOWN)} />
      {hidden > 0 && (
        <p className="mb-2 text-muted-foreground">
          И ещё {plural(hidden, FORMS.transfer)}.
        </p>
      )}
      <p className="font-semibold">
        {plan.length > 0 ? (
          <>
            После зачёта остаётся {plural(plan.length, FORMS.transfer)} на{" "}
            <Money amount={add(plan)} step={step} />.
          </>
        ) : (
          "После зачёта платить больше не нужно."
        )}
      </p>
      <Transfers group={group} rows={plan} />
      <TextLink href={`${paths.explain(group.id)}#${WHY_ID}`}>{whyTitle(group)}</TextLink>
    </Disclosure>
  )
}
