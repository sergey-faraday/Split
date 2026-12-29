/**
 * A second, deliberately different implementation of the money rules, used only to check the
 * first one. It counts in BigInt, keeps a matrix "who owes whom" instead of sums by member and
 * finds the shortest plan by trying everything. It must not import calculations from `src/core`.
 *
 * @module tests/support/oracle
 */

/** A record as people would tell it: roubles and kopecks are already whole kopecks. */
export interface OracleExpense {
  amount: number
  payer: number
  shares: readonly { member: number; amount: number }[]
}

/** Money that one member gave to another. */
export interface OracleTransfer {
  from: number
  to: number
  amount: number
}

/** How many times more random cases to run: `FUZZ=20 pnpm test`. */
export const FUZZ = Number(process.env.FUZZ ?? 1)

/** Start of the random cases. A failed test prints it; the same `SEED` and `FUZZ` repeat them. */
export const SEED = process.env.SEED ? Number(process.env.SEED) : undefined

/**
 * Equal shares, dealt like cards: the payer is first in the queue when they take part, then the
 * others in join order. The person at place `i` gets `floor((units + n − 1 − i) / n)` steps.
 */
export function dealEqually(
  amount: number,
  members: readonly number[],
  payer: number,
  step: number
): Map<number, number> {
  const sorted = [...members].sort((a, b) => a - b)
  const queue = members.includes(payer)
    ? [...sorted.filter((m) => m >= payer), ...sorted.filter((m) => m < payer)]
    : sorted
  const n = BigInt(queue.length)
  const units = BigInt(amount) / BigInt(step)
  return new Map(
    queue.map((member, i) => [
      member,
      Number(((units + n - 1n - BigInt(i)) / n) * BigInt(step)),
    ])
  )
}

/** Balances by member: what others owe them minus what they owe to others. */
export function netDebts(
  members: readonly number[],
  expenses: readonly OracleExpense[],
  transfers: readonly OracleTransfer[]
): Map<number, number> {
  const owes = new Map<string, bigint>()
  const add = (debtor: number, creditor: number, amount: number) => {
    const key = `${debtor}>${creditor}`
    owes.set(key, (owes.get(key) ?? 0n) + BigInt(amount))
  }
  for (const { payer, shares } of expenses) {
    for (const share of shares) add(share.member, payer, share.amount)
  }
  // Money given away is a new debt of the receiver.
  for (const { from, to, amount } of transfers) add(to, from, amount)
  const debt = (debtor: number, creditor: number) =>
    owes.get(`${debtor}>${creditor}`) ?? 0n
  return new Map(
    members.map((me) => [
      me,
      Number(members.reduce((sum, other) => sum + debt(other, me) - debt(me, other), 0n)),
    ])
  )
}

/**
 * Length of the shortest list of transfers that settles the balances. Tries every partner for
 * the first person with a balance: exponential, meant for up to eight people.
 */
export function fewestTransfers(balances: readonly number[]): number {
  const [first, ...rest] = balances.filter((balance) => balance !== 0)
  if (first === undefined) return 0
  let best = Infinity
  const tried = new Set<number>()
  rest.forEach((other, i) => {
    if (Math.sign(other) === Math.sign(first) || tried.has(other)) return
    tried.add(other)
    best = Math.min(best, 1 + fewestTransfers(rest.with(i, other + first)))
  })
  return best
}
