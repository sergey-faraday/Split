/**
 * Names of members and pairs "from → to".
 *
 * @module components/domain/shared/member
 */

import type { GroupView } from "@/contract/views"
import type { MemberNo } from "@/core/split"
import { Badge } from "@/components/ui/badge"
import { Avatar, DISC_TONES } from "@/components/ui/disc"
import { memberLabels } from "@/lib/member-names"

/** What is needed to name a member. */
export type People = Pick<GroupView, "me" | "members">

function labelOf(members: People["members"], no: MemberNo, me?: MemberNo): string {
  const label = memberLabels(members, me).get(no)
  if (label === undefined) throw new Error(`Member ${no} is not in the group`)
  return label
}

/** Name by join number. People with names that look alike are told apart: "Петя №2". */
export const nameOf = ({ members }: Pick<GroupView, "members">, no: MemberNo): string =>
  labelOf(members, no)

/** Colour of a member. It depends only on the join number, so it is the same on every page. */
export const toneOf = (no: MemberNo) => DISC_TONES[(no - 1) % DISC_TONES.length]!

/** Coloured circle of a member. The name stands next to it. */
export function MemberAvatar({
  people,
  no,
  size,
}: {
  people: Pick<GroupView, "members">
  no: MemberNo
  size?: "sm"
}) {
  return <Avatar name={nameOf(people, no)} tone={toneOf(no)} size={size} />
}

/** Name with "(вы)" for the reader, for places where a badge does not fit. */
export const nameWithYou = ({ members, me }: People, no: MemberNo): string =>
  labelOf(members, no, me)

/** Name with a badge for the reader. Long names wrap. */
export function Member({ people, no }: { people: People; no: MemberNo }) {
  return (
    <>
      {nameOf(people, no)}
      {no === people.me && (
        <>
          {" "}
          <Badge>Вы</Badge>
        </>
      )}
    </>
  )
}

/**
 * "Дима → Петя". The arrow is read aloud as "получатель".
 *
 * @param props.plain - Without the badge "Вы", where the sentence already speaks to the reader.
 */
export function Pair({
  people,
  from,
  to,
  plain = false,
}: {
  people: People
  from: MemberNo
  to: MemberNo
  plain?: boolean
}) {
  const name = (no: MemberNo) =>
    plain ? nameOf(people, no) : <Member people={people} no={no} />
  return (
    <>
      {name(from)} <Arrow /> {name(to)}
    </>
  )
}

/** Arrow between two names. */
export function Arrow() {
  return (
    <>
      <span aria-hidden>→</span>
      <span className="sr-only">, получатель: </span>
    </>
  )
}
