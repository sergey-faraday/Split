/**
 * Dividing an expense between members.
 *
 * Members are identified by their join number inside the group (1..20), which doubles as the
 * stable order for handing out indivisible remainders.
 *
 * @module core/split
 */

import { CoreError } from "./errors"
import { assertMultiple, type AmountStep } from "./money"

/** Join number of a member inside a group, starting from 1. */
export type MemberNo = number

/** Shares by member. Only members with a positive share are present. */
export type Shares = Map<MemberNo, number>

/**
 * Splits an amount equally, one step at a time for the remainder.
 *
 * Everyone gets `floor(units / n)` steps. The `units % n` leftover steps go one each to
 * consecutive members in join order, starting from the payer, or from the first member when the
 * payer does not take part. Shares differ by one step at most, and a symmetrical trip (everyone
 * pays the same amount for everyone) always ends with zero balances.
 *
 * @example
 * splitEqual(10_000, [1, 2, 3], 1, 1) // 33,34 + 33,33 + 33,33
 * splitEqual(10_000, [1, 2, 3], 1, 100) // 34 + 33 + 33
 *
 * @throws {CoreError} `no_participants`, `duplicate_participant`, `kopecks_not_allowed`, or
 *   `too_small` when somebody would get nothing.
 */
export function splitEqual(
  amount: number,
  members: readonly MemberNo[],
  payer: MemberNo,
  step: AmountStep
): Shares {
  const n = members.length
  if (n === 0) throw new CoreError("no_participants")
  if (new Set(members).size !== n) throw new CoreError("duplicate_participant")
  assertMultiple(amount, step)

  const units = amount / step
  if (units < n) throw new CoreError("too_small")

  const order = [...members].sort((a, b) => a - b)
  const base = Math.floor(units / n)
  const extra = units % n
  const start = Math.max(order.indexOf(payer), 0)
  return new Map(
    order.map((member, i) => {
      const getsExtra = (i - start + n) % n < extra
      return [member, (base + (getsExtra ? 1 : 0)) * step]
    })
  )
}

/**
 * Validates shares typed by hand and drops zero ones ("an empty field means not taking part").
 *
 * @throws {CoreError} `type`, `negative_share`, `kopecks_not_allowed`, `no_participants` or
 *   `shares_mismatch` when the shares do not add up to the amount exactly.
 */
export function checkManualShares(
  amount: number,
  shares: Iterable<readonly [MemberNo, number]>,
  step: AmountStep
): Shares {
  const kept: [MemberNo, number][] = []
  let sum = 0
  for (const [member, share] of shares) {
    if (!Number.isSafeInteger(share)) throw new CoreError("type")
    if (share < 0) throw new CoreError("negative_share")
    if (share === 0) continue
    kept.push([member, share])
    sum += share
  }
  for (const [, share] of kept) assertMultiple(share, step)
  if (kept.length === 0) throw new CoreError("no_participants")
  if (new Set(kept.map(([member]) => member)).size !== kept.length) {
    throw new CoreError("duplicate_participant")
  }
  if (sum !== amount) throw new CoreError("shares_mismatch")
  return new Map(kept.sort((a, b) => a[0] - b[0]))
}

/** Tells whether an equal split leaves indivisible steps, so the form has to explain them. */
export function hasRemainder(amount: number, members: number, step: AmountStep): boolean {
  return members > 0 && (amount / step) % members !== 0
}
