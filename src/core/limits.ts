/**
 * Product limits in one place.
 *
 * Forms, server actions, the calculation core and the documentation all refer to these
 * constants. When a limit changes, change it here and in the matching database constraint
 * (`src/server/db/schema.ts`), then generate a migration.
 *
 * All money values are integers in kopecks (1 ₽ = 100 kopecks).
 *
 * @module core/limits
 */

/** Largest single expense, and largest transfer that does not match a recommendation: 10 000 000 ₽. */
export const MAX_AMOUNT = 1_000_000_000

/**
 * Largest absolute balance of one member: 30 000 000 000 ₽.
 *
 * It equals (max active expenses + max active transfers) × MAX_AMOUNT. While records are only
 * being added nobody can reach it; the check matters only for void-and-re-enter cycles. It
 * guarantees that every row of a settlement plan still fits into the database constraint.
 */
export const BALANCE_LIMIT = 3_000_000_000_000

/** Members per group. Also the largest input of the exact settlement algorithm (`2^20` masks). */
export const MAX_MEMBERS = 20

/** Active (not voided) expenses per group. */
export const MAX_ACTIVE_EXPENSES = 2_000

/** Active (not voided) transfers per group. A separate quota: expenses do not consume it. */
export const MAX_ACTIVE_TRANSFERS = 1_000

/** Longest accepted text of an amount field, in Unicode code points. */
export const MAX_AMOUNT_INPUT_LENGTH = 20

/** Longest group name and expense title, in characters. */
export const MAX_TITLE_LENGTH = 100

/** Longest member name, in characters. */
export const MAX_NAME_LENGTH = 50

/** Shortest password, in Unicode code points. No composition rules (NIST SP 800-63B-4). */
export const PASSWORD_MIN_LENGTH = 15

/** Longest password, in Unicode code points. */
export const PASSWORD_MAX_LENGTH = 128

/** An invite link works for this many days. */
export const INVITE_TTL_DAYS = 14

/** An invite link works for this many joins. */
export const INVITE_MAX_JOINS = 10

/** How long a signed-in session lives, in days. */
export const SESSION_TTL_DAYS = 30

/** Failed sign-ins of one account from one network before a pause. */
export const LOGIN_FAILURES_PER_SOURCE = 10

/** Failed sign-ins of one account from everywhere before a pause. */
export const LOGIN_FAILURES_PER_ACCOUNT = 100

/** Window in which failures are counted, also the longest pause. */
export const LOGIN_WINDOW_MINUTES = 15

/** New accounts from one network in {@link CREATION_WINDOW_MINUTES}. */
export const REGISTRATIONS_PER_NETWORK = 20

/** New groups of one person in {@link CREATION_WINDOW_MINUTES}. */
export const GROUPS_PER_USER = 20

/** Attempts of one person to join by invite in {@link CREATION_WINDOW_MINUTES}. */
export const JOINS_PER_USER = 30

/** Window in which registrations, new groups and joins are counted. */
export const CREATION_WINDOW_MINUTES = 60
