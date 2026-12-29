/**
 * Answer to the main question of the reader: how much to pay or to receive, and from whom.
 *
 * @module components/domain/balance/personal-block
 */

import { CircleCheck } from "lucide-react"
import { Hero } from "@/components/ui/hero"
import type { GroupView } from "@/contract/views"
import { formatMoney } from "@/lib/format"
import { nameOf, Pair } from "@/components/domain/shared/member"
import { BigMoney, Money } from "@/components/domain/shared/money"
import { TransferButton } from "@/components/domain/transfer/transfer-button"

/** Block of a person who owes nothing and waits for nothing. */
function Settled({ group }: { group: GroupView }) {
  const everyone = group.state.plan.length === 0
  const zero = formatMoney(0, group.step)
  return (
    <Hero settled>
      <CircleCheck aria-hidden className="size-8" />
      <h2 className="mt-2 display text-3xl">
        {everyone ? "Все в расчёте" : "Вы в расчёте"}
      </h2>
      <p className="font-medium">
        {everyone
          ? `У всех ${zero}. Переводы больше не нужны.`
          : `Ваш баланс ${zero}. Переводить вам ничего не нужно.`}
      </p>
    </Hero>
  )
}

/**
 * The bright block at the top of a group with the buttons that record the transfers. Needs
 * `TransferHost` above.
 */
export function PersonalBlock({ group }: { group: GroupView }) {
  const { me, step, state } = group
  const { balance } = state.members.find((row) => row.member === me)!
  if (balance === 0) return <Settled group={group} />

  const rows = state.plan.filter((row) => row.from === me || row.to === me)
  const [single] = rows
  return (
    <Hero>
      <h2 className="font-medium">{balance < 0 ? "Вам нужно вернуть" : "Вам должны"}</h2>
      <p>
        <BigMoney amount={Math.abs(balance)} step={step} />
      </p>
      {single && rows.length === 1 ? (
        <>
          <p className="text-lg font-semibold wrap-anywhere">
            <Pair people={group} from={single.from} to={single.to} plain />
          </p>
          <TransferButton preset={single} variant="dark" className="mt-3">
            <span>
              Отметить перевод
              <span className="sr-only">
                {" "}
                <Money amount={single.amount} step={step} />
              </span>
            </span>
          </TransferButton>
        </>
      ) : (
        <ul className="mt-2 w-full *:not-last:border-b *:not-last:border-foreground/20">
          {rows.map((row) => (
            <li
              key={`${row.from}-${row.to}`}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <span className="min-w-0 wrap-anywhere">
                <Pair people={group} from={row.from} to={row.to} plain />
                <Money amount={row.amount} step={step} className="block font-semibold" />
              </span>
              <TransferButton preset={row} variant="dark" size="sm">
                <span>
                  Отметить
                  <span className="sr-only">
                    {" "}
                    перевод {nameOf(group, row.from)}, получатель {nameOf(group, row.to)}
                  </span>
                </span>
              </TransferButton>
            </li>
          ))}
        </ul>
      )}
    </Hero>
  )
}
