/**
 * Names of members on the screen. Two people may be called the same, so the interface adds the
 * join number to names that look alike: "Петя №2" and "Петя №5". Money must never go to a wrong
 * person because of a name.
 *
 * @module lib/member-names
 */

import type { MemberView } from "@/contract/views"
import type { MemberNo } from "@/core/split"
import { lookOf } from "./text"

type Named = Pick<MemberView, "no" | "name">
type Labels = ReadonlyMap<MemberNo, string>

/** Labels by list of members. A list is created once per request, so it is a safe cache key. */
const cache = new WeakMap<readonly Named[], Map<MemberNo | null, Labels>>()

/** Numbers of members whose labels look like the label of somebody else. */
function clashing(labels: Labels): MemberNo[] {
  const groups = new Map<string, MemberNo[]>()
  for (const [no, label] of labels) {
    const look = lookOf(label)
    groups.set(look, [...(groups.get(look) ?? []), no])
  }
  return [...groups.values()].filter((group) => group.length > 1).flat()
}

/** Adds numbers until no two labels look alike. */
function buildLabels(members: readonly Named[], me: MemberNo | null): Labels {
  const names = new Map(members.map((member) => [member.no, member.name]))
  const labels = () =>
    new Map([...names].map(([no, name]) => [no, no === me ? `${name} (вы)` : name]))
  const clash = () => new Set([...clashing(names), ...clashing(labels())])
  for (let same = clash(); same.size > 0; same = clash()) {
    for (const no of same) names.set(no, `${names.get(no)}\u00a0№${no}`)
  }
  return labels()
}

/**
 * Labels of all members, different for every member.
 *
 * Somebody may be registered as "Петя №2" or "Саша (вы)", so the final labels are compared, not
 * the names: those that still look alike get their number too.
 *
 * @param me - The reader. Their label ends with "(вы)". Without it nobody is marked.
 */
export function memberLabels(
  members: readonly Named[],
  me: MemberNo | null = null
): Labels {
  const known = cache.get(members) ?? new Map<MemberNo | null, Labels>()
  cache.set(members, known)
  const labels = known.get(me) ?? buildLabels(members, me)
  known.set(me, labels)
  return labels
}
