/**
 * Balances and the plan of transfers of the prototype.
 *
 * The product has its own calculation in `src/core`. This one is here so that the prototype works
 * on its own page, without a server.
 *
 * @module prototype/calculate
 */
import { categories } from "./data.js"
import { sum } from "./format.js"

/** Balances, spending by category, debts and the plan of a group. */
export function calculate(g) {
  const rows = g.names.map((name, i) => ({
    i,
    name,
    paid: 0,
    share: 0,
    sent: 0,
    got: 0,
    entries: [],
  }))
  const charges = categories.map(() => 0),
    direct = []
  g.logs.forEach((op) => {
    if (op.void) return
    if (op.isTransfer) {
      rows[op.from].sent += op.amount
      rows[op.to].got += op.amount
      rows[op.from].entries.push(["Перевод → " + g.names[op.to], op.amount])
      rows[op.to].entries.push(["Перевод от " + g.names[op.from], -op.amount])
    } else {
      rows[op.payer].paid += op.amount
      charges[op.cat] += op.amount
      rows.forEach((r) => {
        const part = op.shares[r.i] || 0,
          paid = op.payer === r.i ? op.amount : 0
        r.share += part
        if (part || paid) r.entries.push([op.title, paid - part, paid, part])
        if (part && !paid) direct.push({ from: r.i, to: op.payer, amount: part })
      })
    }
  })
  rows.forEach((r) => (r.net = r.paid - r.share + r.sent - r.got))
  const plan = settle(rows).sort(
    (a, b) => Number(involved(b, g.me)) - Number(involved(a, g.me)) || b.amount - a.amount
  )
  return { rows, charges, direct, total: sum(charges), plan }
}

// For every mask of people: the largest number of independent groups with a zero sum.
function settle(rows) {
  const ids = rows.filter((r) => r.net !== 0).map((r) => r.i),
    n = ids.length
  const moves = []
  if (!n) return moves
  const size = 2 ** n,
    sums = new Float64Array(size),
    dp = new Uint8Array(size)
  for (let m = 1; m < size; m++) {
    const b = m & -m
    sums[m] = sums[m ^ b] + rows[ids[31 - Math.clz32(b)]].net
    let best = 0
    for (let k = m; k; k &= k - 1) best = Math.max(best, dp[m ^ (k & -k)])
    dp[m] = best + Number(sums[m] === 0)
  }
  const debt = [],
    credit = []
  for (let m = size - 1; m;) {
    const target = dp[m] - Number(sums[m] === 0)
    let k = m
    while (dp[m ^ (k & -k)] !== target) k &= k - 1
    const bit = k & -k,
      i = ids[31 - Math.clz32(bit)],
      amount = rows[i].net
    ;(amount < 0 ? debt : credit).push({ i, left: Math.abs(amount) })
    m ^= bit
    if (sums[m] !== 0) continue
    while (debt.length && credit.length) {
      const a = debt.at(-1),
        b = credit.at(-1),
        p = Math.min(a.left, b.left)
      moves.push({ from: a.i, to: b.i, amount: p })
      a.left -= p
      b.left -= p
      if (!a.left) debt.pop()
      if (!b.left) credit.pop()
    }
  }
  return moves
}

/** Splits a sum equally. The rest goes to the payer first, then in the order of joining. */
export function split(amount, ids, payer) {
  const start = Math.max(0, ids.indexOf(payer)),
    n = ids.length
  return Object.fromEntries(
    ids.map((id, k) => [
      id,
      Math.floor(amount / n) + Number((k + n - start) % n < amount % n),
    ])
  )
}

/** Tells whether the person sends or gets this transfer. */
export function involved(t, me) {
  return t.from === me || t.to === me
}
