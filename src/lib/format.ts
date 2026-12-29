/**
 * The only place that turns money into text.
 *
 * Rules (see `docs/design.md`, "Суммы"): the group mode decides the number of fraction digits,
 * never the value itself; digits are grouped with NBSP; the minus sign is U+2212; zero has no
 * sign. ESLint forbids `Intl.NumberFormat`, `toFixed` and the "₽" literal concatenation elsewhere.
 *
 * @module lib/format
 */

import { STEP_KOPECK, type AmountStep } from "@/core/money"

/** `none`: magnitude with a minus only for negatives. `always`: "+" for positive values too. */
type SignMode = "none" | "always"

/** Formatters are expensive to construct, so one per combination is kept. */
const formatters = new Map<string, Intl.NumberFormat>()

/** Returns a cached rouble formatter with a fixed number of fraction digits. */
function formatter(step: AmountStep, sign: SignMode): Intl.NumberFormat {
  const key = `${step}:${sign}`
  let found = formatters.get(key)
  if (!found) {
    const digits = step === STEP_KOPECK ? 2 : 0
    found = new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: sign === "always" ? "exceptZero" : "negative",
    })
    formatters.set(key, found)
  }
  return found
}

/**
 * Formats kopecks for display.
 *
 * @example
 * formatMoney(1_350_000, 100) // "13 500 ₽"
 * formatMoney(1_350_000, 1) // "13 500,00 ₽"
 * formatMoney(200_000, 100, "always") // "+2 000 ₽"
 */
export function formatMoney(
  amount: number,
  step: AmountStep,
  sign: SignMode = "none"
): string {
  return formatter(step, sign)
    .formatToParts(amount / 100)
    .map((part) => (part.type === "minusSign" ? "\u2212" : part.value))
    .join("")
}

/** Like {@link formatMoney} without the currency sign, for "500 из 1 500 ₽". */
export function formatNumber(amount: number, step: AmountStep): string {
  return formatMoney(amount, step).replace(/\s₽$/, "")
}

/**
 * Formats kopecks the way a person types them into a field: grouped digits, kopecks only when
 * there are any, no currency sign.
 *
 * @example
 * formatAmountInput(150_000) // "1 500"
 * formatAmountInput(10_050) // "100,50"
 */
export function formatAmountInput(amount: number): string {
  const roubles = String(Math.trunc(amount / 100)).replace(/\B(?=(\d{3})+$)/g, "\u00a0")
  const kopecks = amount % 100
  return kopecks === 0 ? roubles : `${roubles},${String(kopecks).padStart(2, "0")}`
}

const percent = new Intl.NumberFormat("ru-RU", {
  style: "percent",
  maximumFractionDigits: 1,
})

/**
 * Formats a part of the whole. A small category never looks like nothing, and a large one never
 * looks like everything while there are others.
 *
 * @example
 * formatPercent(0.5556) // "55,6%", as in the design system
 */
export function formatPercent(part: number): string {
  const [shown, sign] =
    part > 0 && part < 0.001
      ? [0.001, "<"]
      : part > 0.999 && part < 1
        ? [0.999, ">"]
        : [part, ""]
  return sign + percent.format(shown).replace(/\s/, "")
}

/** Role of a balance in words. The word always accompanies the amount: colour is never enough. */
export function balanceWord(balance: number): "к получению" | "к возврату" | "в расчёте" {
  if (balance > 0) return "к получению"
  if (balance < 0) return "к возврату"
  return "в расчёте"
}
