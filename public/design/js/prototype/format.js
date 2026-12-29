/**
 * Money, numbers and words as text, and the reading of a typed sum.
 *
 * @module prototype/format
 */

/** The largest sum of one record and the largest balance. */
export const MAX = 1_000_000_000,
  LIMIT = 3_000_000_000_000

/** Escapes a text typed by a person. */
export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  )

/** Kopecks as a number with spaces between thousands. */
export const number = (n) =>
  Math.abs(Math.trunc(n / 100))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") +
  (n % 100 ? "," + String(Math.abs(n % 100)).padStart(2, "0") : "")

/** Kopecks as plain text with the sign of the rouble. */
export const cash = (n, signed = false) =>
  (n < 0 ? "−" : n > 0 && signed ? "+" : "") + number(n) + "\u00a0₽"

/** Kopecks as markup. A long sum gets a smaller size. */
export const money = (n, signed = false) => {
  const value = cash(n, signed)
  return (
    '<span class="pr-money' +
    (value.length >= 12 ? " pr-long" : "") +
    '">' +
    value +
    "</span>"
  )
}

/** The main sum of a screen, sized to its width. */
export const headlineAmount = (n) =>
  `<div class="pr-big" style="--pr-fit:${(155 / cash(n).length).toFixed(2)}cqi">${money(n)}</div>`

/** Reads a typed sum. Returns kopecks or null. */
export const parse = (str) => {
  const s = str.trim().replace(/[\u00a0\u202f]/g, " ")
  if (!/^(?:\d+|\d{1,3}(?: \d{3})+)(?:[.,]\d{1,2})?$/.test(s)) return null
  const [whole, fraction = ""] = s.replaceAll(" ", "").split(/[.,]/)
  const n = Number(whole) * 100 + Number(fraction.padEnd(2, "0"))
  return Number.isSafeInteger(n) && n > 0 && n <= MAX ? n : null
}

/** A number with the right form of a Russian word. */
export const count = (n, forms) =>
  n +
  "\u00a0" +
  forms[
    n % 100 >= 11 && n % 100 <= 14
      ? 2
      : n % 10 === 1
        ? 0
        : n % 10 >= 2 && n % 10 <= 4
          ? 1
          : 2
  ]

/** Number of people in words. */
export const membersCount = (n) => count(n, ["участник", "участника", "участников"])

/** Number of transfers in words. */
export const movesCount = (n) => count(n, ["перевод", "перевода", "переводов"])

/** What a balance means, in words. */
export const role = (n) => (n > 0 ? "К получению" : n < 0 ? "К возврату" : "В расчёте")

/** Class of a balance: to get or to pay. */
export const tone = (n) => (n > 0 ? "pr-gain" : n < 0 ? "pr-debt" : "")

/** Adds up numbers. */
export const sum = (xs) => xs.reduce((a, b) => a + b, 0)
