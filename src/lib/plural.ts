/**
 * Russian plural forms and counting phrases.
 *
 * @module lib/plural
 */

const rules = new Intl.PluralRules("ru-RU")

/** Forms for 1, 2 and 5: `["перевод", "перевода", "переводов"]`. */
type PluralForms = readonly [one: string, few: string, many: string]

/** Picks the right form for a number. Phrases with a verb pass three complete phrases. */
export function pluralForm(count: number, [one, few, many]: PluralForms): string {
  const rule = rules.select(count)
  return rule === "one" ? one : rule === "few" ? few : many
}

/** Number with its noun: `plural(3, FORMS.expense)` gives "3 расхода". */
export function plural(count: number, forms: PluralForms): string {
  return `${count}\u00a0${pluralForm(count, forms)}`
}

/** Nouns the interface counts. */
export const FORMS = {
  expense: ["расход", "расхода", "расходов"],
  transfer: ["перевод", "перевода", "переводов"],
  member: ["участник", "участника", "участников"],
  operation: ["операция", "операции", "операций"],
  minute: ["минуту", "минуты", "минут"],
} as const satisfies Record<string, PluralForms>

const WORDS = [
  "ноль",
  "один",
  "два",
  "три",
  "четыре",
  "пять",
  "шесть",
  "семь",
  "восемь",
  "девять",
  "десять",
]

/** Spells small masculine numbers in words, keeps larger ones as digits. */
export function numberWord(count: number): string {
  return WORDS[count] ?? String(count)
}
