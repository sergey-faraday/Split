"use client"
/**
 * Choice of the sides for a transfer that is not in the plan.
 *
 * @module components/domain/transfer/transfer-sides
 */

import { ArrowUpDown } from "lucide-react"
import { useId } from "react"
import { Button } from "@/components/ui/button"
import { Field, NativeSelect } from "@/components/ui/field"
import type { MemberNo } from "@/core/split"
import {
  Member,
  MemberAvatar,
  nameOf,
  type People,
} from "@/components/domain/shared/member"

/** Sides of a transfer. */
export interface Sides {
  from: MemberNo
  to: MemberNo
}

/** One side is always the reader: nobody can mark a transfer between two other people. */
export function TransferSides({
  people,
  sides,
  disabled,
  onChange,
}: {
  people: People
  sides: Sides
  disabled: boolean
  onChange: (sides: Sides) => void
}) {
  const prefix = useId()
  const side = (id: keyof Sides, label: string) =>
    sides[id] === people.me ? (
      <div>
        <p className="text-sm font-semibold">{label}</p>
        <p className="mt-2 flex h-12 items-center gap-2 font-medium">
          <MemberAvatar people={people} no={people.me} size="sm" />
          <Member people={people} no={people.me} />
        </p>
      </div>
    ) : (
      <Field id={`${prefix}-${id}`} label={label}>
        {(control) => (
          <NativeSelect
            {...control}
            icon={<MemberAvatar people={people} no={sides[id]} size="sm" />}
            value={sides[id]}
            disabled={disabled}
            onChange={(event) => onChange({ ...sides, [id]: Number(event.target.value) })}
          >
            {people.members
              .filter((member) => member.no !== people.me)
              .map((member) => (
                <option key={member.no} value={member.no}>
                  {nameOf(people, member.no)}
                </option>
              ))}
          </NativeSelect>
        )}
      </Field>
    )
  return (
    <div className="flex flex-col gap-3">
      {side("from", "Отправитель")}
      <Button
        variant="soft"
        size="sm"
        disabled={disabled}
        className="self-start"
        onClick={() => onChange({ from: sides.to, to: sides.from })}
      >
        <ArrowUpDown aria-hidden />
        Поменять местами
      </Button>
      {side("to", "Получатель")}
    </div>
  )
}
