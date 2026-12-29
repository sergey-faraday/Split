/**
 * Expense categories. The set is closed: the breakdown on the group page depends on it.
 *
 * To add a category, extend {@link CATEGORY_IDS} and {@link CATEGORY_LABELS}, then generate a
 * migration for the check constraint of `expenses.category`.
 *
 * @module contract/categories
 */

/** Identifiers stored in the database, in the order of the form. */
export const CATEGORY_IDS = [
  "food",
  "transport",
  "lodging",
  "fun",
  "shopping",
  "other",
] as const

/** Identifier of a category. */
export type CategoryId = (typeof CATEGORY_IDS)[number]

/** Names shown to people. */
export const CATEGORY_LABELS: Record<CategoryId, string> = {
  food: "Еда",
  transport: "Транспорт",
  lodging: "Жильё",
  fun: "Развлечения",
  shopping: "Покупки",
  other: "Другое",
}
