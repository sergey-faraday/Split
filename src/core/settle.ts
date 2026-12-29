/**
 * The settlement plan: the smallest list of transfers that brings every balance to zero.
 *
 * Finding the minimum is equivalent to cutting the non-zero balances into as many zero-sum
 * groups as possible: a group of k members needs exactly k − 1 transfers. The cut is found with
 * dynamic programming over subsets (`O(2^n · n)`), which takes milliseconds for the 20-member
 * limit of a group, so no approximate fallback exists.
 *
 * Several plans can be equally short, for example when two creditors are owed the same amount.
 * The first of them is always taken, comparing rows by sender, then receiver, then the larger
 * amount. That is why paying one row never changes the others: the remaining rows are still the
 * first plan for the remaining balances.
 *
 * @module core/settle
 */

import { CoreError } from "./errors"
import { MAX_MEMBERS } from "./limits"
import type { MemberNo } from "./split"

/** One recommended transfer. */
export interface PlanRow {
  /** Debtor who sends the money. */
  from: MemberNo
  /** Creditor who receives it. */
  to: MemberNo
  /** Amount in kopecks, always positive. */
  amount: number
}

/** Balance of a member in kopecks. Positive: the member is owed money. */
type Balance = readonly [MemberNo, number]

/**
 * Finds everyone who can settle together with the given member in some shortest plan.
 *
 * `best[mask]` is the largest number of zero-sum prefixes on the way from the empty set to
 * `mask`; for a zero-sum `mask` it is the largest number of groups the set can be cut into.
 *
 * @param amounts - Non-zero balances that add up to zero.
 * @param member - Index of the member in `amounts`.
 * @returns Bit mask of indexes, including the member.
 */
function companions(amounts: number[], member: number): number {
  const size = 2 ** amounts.length
  const sums = new Float64Array(size)
  const best = new Uint8Array(size)
  for (let mask = 1; mask < size; mask++) {
    const low = mask & -mask
    const sum = sums[mask ^ low]! + amounts[31 - Math.clz32(low)]!
    sums[mask] = sum
    let top = 0
    for (let m = mask; m !== 0; m &= m - 1) {
      const value = best[mask ^ (m & -m)]!
      if (value > top) top = value
    }
    best[mask] = sum === 0 ? top + 1 : top
  }

  const full = size - 1
  let found = 0
  for (let mask = 1; mask < size; mask++) {
    // A zero-sum set is a group of a shortest plan when the others still make all the rest.
    if (((mask >> member) & 1) === 0 || sums[mask] !== 0) continue
    if (best[full ^ mask]! + 1 === best[full]) found |= mask
  }
  return found
}

/**
 * Builds the shortest settlement plan for the given balances.
 *
 * Guarantees: only debtors pay, only creditors receive, no row exceeds the balance of either
 * side, the result does not depend on the order of the input, the number of rows is minimal, and
 * paying any row leaves the others as they are.
 *
 * @param balances - Balance of every member; the sum must be zero.
 * @returns Rows sorted by amount (largest first), then by sender and receiver.
 * @throws {CoreError} `too_many_balances` for more than {@link MAX_MEMBERS} non-zero balances.
 */
export function settle(balances: ReadonlyMap<MemberNo, number>): PlanRow[] {
  const nonZero: Balance[] = [...balances]
    .filter(([, balance]) => balance !== 0)
    .sort((a, b) => a[0] - b[0])
  if (nonZero.reduce((sum, [, balance]) => sum + balance, 0) !== 0) {
    throw new Error("Balances must add up to zero")
  }
  if (nonZero.length > MAX_MEMBERS) throw new CoreError("too_many_balances")

  const rows: PlanRow[] = []
  let open = nonZero
  while (open.length > 0) {
    const debtor = open.findIndex(([, balance]) => balance < 0)
    const amounts = open.map(([, balance]) => balance)
    const together = companions(amounts, debtor)
    const creditor = amounts.findIndex((b, i) => b > 0 && ((together >> i) & 1) === 1)
    const amount = Math.min(-amounts[debtor]!, amounts[creditor]!)
    rows.push({ from: open[debtor]![0], to: open[creditor]![0], amount })
    amounts[debtor]! += amount
    amounts[creditor]! -= amount
    open = open
      .map(([member], i): Balance => [member, amounts[i]!])
      .filter(([, balance]) => balance !== 0)
  }
  return rows.sort((a, b) => b.amount - a.amount || a.from - b.from || a.to - b.to)
}
