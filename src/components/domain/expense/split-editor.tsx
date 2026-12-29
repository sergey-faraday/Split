"use client"
/**
 * Who shares an expense: equally or with exact amounts.
 *
 * @module components/domain/expense/split-editor
 */

import { Checkbox } from "@/components/ui/choice"
import { FieldError, FieldSet } from "@/components/ui/field"
import { STEP_KOPECK, type AmountStep } from "@/core/money"
import type { MemberNo, Shares } from "@/core/split"
import { AmountInput } from "@/components/domain/shared/amount-input"
import type { ExpenseDraft } from "./expense-draft"
import {
  Member,
  MemberAvatar,
  nameOf,
  type People,
} from "@/components/domain/shared/member"
import { Money } from "@/components/domain/shared/money"

/**
 * Names those whose share is one step larger, because the amount does not divide evenly. Renders
 * nothing when it does.
 */
export function RemainderNote({
  people,
  step,
  shares,
}: {
  people: Pick<People, "members">
  step: AmountStep
  shares: readonly { member: MemberNo; amount: number }[]
}) {
  const smallest = Math.min(...shares.map((share) => share.amount))
  const larger = shares.filter((share) => share.amount > smallest)
  if (larger.length === 0) return null
  return (
    <p className="mt-2 text-sm text-muted-foreground">
      Сумма не делится поровну. Доля на {step === STEP_KOPECK ? "копейку" : "рубль"}{" "}
      больше: {larger.map((share) => nameOf(people, share.member)).join(", ")}.
    </p>
  )
}

/** Checkboxes with the exact share of everyone. */
export function EqualSplit({
  people,
  step,
  draft,
  shares,
  error,
  onChange,
}: {
  people: People
  step: AmountStep
  draft: ExpenseDraft
  shares: Shares | null
  error?: string
  onChange: (members: MemberNo[]) => void
}) {
  const chosen = new Set(draft.members)
  const all = people.members.map((member) => member.no)
  const everyone = chosen.size === all.length
  return (
    <FieldSet
      legend={`Кто участвует: ${chosen.size} из ${all.length}`}
      error={error}
      errorId="split-error"
    >
      <label className="flex min-h-13 items-center gap-3 font-medium">
        <Checkbox checked={everyone} onChange={() => onChange(everyone ? [] : all)} />
        Все участники
      </label>
      <ul className="*:border-b">
        {all.map((no) => (
          <li key={no}>
            <label className="flex min-h-13 items-center gap-3 py-2 font-medium">
              <Checkbox
                name="members"
                value={no}
                checked={chosen.has(no)}
                aria-invalid={error ? true : undefined}
                onChange={() => {
                  if (!chosen.delete(no)) chosen.add(no)
                  onChange(all.filter((member) => chosen.has(member)))
                }}
              />
              <span className="min-w-0 flex-1">
                <Member people={people} no={no} />
              </span>
              <span className="shrink-0 text-right">
                {!chosen.has(no) ? (
                  <span className="text-sm font-normal text-muted-foreground">
                    не участвует
                  </span>
                ) : (
                  shares && <Money amount={shares.get(no)!} step={step} />
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {shares && (
        <RemainderNote
          people={people}
          step={step}
          shares={[...shares].map(([member, amount]) => ({ member, amount }))}
        />
      )}
    </FieldSet>
  )
}

/** Id of the message that the shares together are wrong. It is shown in the panel. */
export const SHARES_ERROR_ID = "shares-error"

/**
 * A field for everyone. What is left to assign is shown in the panel at the bottom. A message
 * about all shares together belongs to the group of fields, no single one is marked as wrong.
 */
export function ManualSplit({
  people,
  step,
  draft,
  errors,
  onChange,
}: {
  people: People
  step: AmountStep
  draft: ExpenseDraft
  errors: Record<string, string>
  onChange: (shares: Record<MemberNo, string>) => void
}) {
  return (
    <FieldSet
      legend="Доли участников, ₽: пустое поле значит «не участвует»"
      data-invalid={errors.split ? true : undefined}
      aria-describedby={errors.split ? SHARES_ERROR_ID : undefined}
    >
      <ul className="*:border-b">
        {people.members.map(({ no }, i) => {
          const error = errors[`shares.${no}`]
          return (
            <li key={no} className="py-1">
              <label className="flex min-h-13 items-center gap-3 font-medium">
                <MemberAvatar people={people} no={no} size="sm" />
                <span className="min-w-0 flex-1">
                  <Member people={people} no={no} />
                </span>
                <AmountInput
                  name={`share-${no}`}
                  aria-label={`Доля, ₽: ${nameOf(people, no)}`}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `share-${no}-error` : undefined}
                  step={step}
                  enterKeyHint={i === people.members.length - 1 ? "done" : "next"}
                  placeholder="0"
                  value={draft.shares[no] ?? ""}
                  onChange={(text) => onChange({ ...draft.shares, [no]: text })}
                  className="h-11 w-32 text-right md:w-40"
                />
                <span aria-hidden>₽</span>
              </label>
              {error && <FieldError id={`share-${no}-error`}>{error}</FieldError>}
            </li>
          )
        })}
      </ul>
    </FieldSet>
  )
}
