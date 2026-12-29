"use client"
/**
 * Choice of the member whose balance is explained.
 *
 * @module components/domain/balance/member-picker
 */

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { Field, NativeSelect } from "@/components/ui/field"
import type { MemberNo } from "@/core/split"
import { paths } from "@/lib/paths"
import { MemberAvatar, nameWithYou, type People } from "@/components/domain/shared/member"

/**
 * Select that opens the explanation of the chosen member.
 *
 * Everything passed to a client component travels to the browser, so it takes the two fields it
 * needs and not the whole group with its journal.
 */
export function MemberPicker({
  groupId,
  me,
  members,
  member,
}: {
  groupId: string
  me: MemberNo
  members: People["members"]
  member: MemberNo
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  return (
    <Field id="member" label="Участник" className="mt-4 md:max-w-xs">
      {(control) => (
        <NativeSelect
          {...control}
          key={member}
          icon={<MemberAvatar people={{ members }} no={member} size="sm" />}
          defaultValue={member}
          aria-busy={pending}
          onChange={(event) => {
            const next = Number(event.target.value)
            startTransition(() =>
              router.replace(paths.explain(groupId, next), { scroll: false })
            )
          }}
        >
          {members.map(({ no }) => (
            <option key={no} value={no}>
              {nameWithYou({ me, members }, no)}
            </option>
          ))}
        </NativeSelect>
      )}
    </Field>
  )
}
