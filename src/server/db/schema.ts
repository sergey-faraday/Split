/**
 * Database schema. The source of truth for `drizzle/*.sql`: edit here, then run
 * `pnpm db:generate`. Triggers are written by hand in `drizzle/0003_journal_guard.sql`: one checks
 * the sum of shares at COMMIT, the other makes the journal append-only.
 *
 * Principles:
 *
 * - the journal (`expenses`, `expense_shares`, `transfers` and both `*_voids`) is append-only:
 *   triggers refuse to update, delete or truncate these rows, balances are always derived;
 * - inside a group a person is a join number `member_no` (1..20), and composite foreign keys
 *   make it impossible to reference a member or a record of another group;
 * - money is `bigint` in kopecks, mapped to a JavaScript number (all sums stay below 2^53).
 *
 * @module server/db/schema
 */

import { sql } from "drizzle-orm"
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core"
import { CATEGORY_IDS } from "@/contract/categories"
import {
  BALANCE_LIMIT,
  MAX_AMOUNT,
  MAX_MEMBERS,
  MAX_NAME_LENGTH,
  MAX_TITLE_LENGTH,
} from "@/core/limits"

/** Inlines a constant into a CHECK expression: DDL cannot contain bind parameters. */
const literal = (value: number) => sql.raw(String(value))

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
const money = (name: string) => bigint(name, { mode: "number" })

/** Registered people. The e-mail is visible only to its owner. */
export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    email: text().notNull().unique(),
    name: text().notNull(),
    passwordHash: text("password_hash").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check("users_email_lower", sql`${t.email} = lower(${t.email})`),
    check(
      "users_name_length",
      sql`char_length(${t.name}) between 1 and ${literal(MAX_NAME_LENGTH)}`
    ),
  ]
)

/** Signed-in sessions. Only the SHA-256 of the cookie token is stored. */
export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("sessions_user").on(t.userId)]
)

/** How often something was done inside the current window: failed sign-ins, new accounts. */
export const rateLimits = pgTable("rate_limits", {
  key: text().primaryKey(),
  hits: integer().notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
})

/** Groups. The row is also the lock that serialises all writes of the group. */
export const groups = pgTable(
  "groups",
  {
    id: uuid().primaryKey(),
    name: text().notNull(),
    /** 1: the group counts kopecks. 100: whole roubles only. Never changes. */
    amountStep: smallint("amount_step").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "groups_name_length",
      sql`char_length(${t.name}) between 1 and ${literal(MAX_TITLE_LENGTH)}`
    ),
    check("groups_amount_step", sql`${t.amountStep} in (1, 100)`),
  ]
)

/** People in groups. The name is copied at the moment of joining. */
export const memberships = pgTable(
  "memberships",
  {
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    memberNo: smallint("member_no").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    name: text().notNull(),
    isCreator: boolean("is_creator").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.groupId, t.memberNo] }),
    unique("memberships_user_once").on(t.userId, t.groupId),
    uniqueIndex("memberships_one_creator")
      .on(t.groupId)
      .where(sql`${t.isCreator}`),
    check(
      "memberships_member_no",
      sql`${t.memberNo} between 1 and ${literal(MAX_MEMBERS)}`
    ),
  ]
)

/** Invite links. A group has at most one link that is not revoked. */
export const invites = pgTable(
  "invites",
  {
    id: uuid().primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    /** 256 random bits. Stored as is, because members can copy the link again. */
    token: text().notNull().unique(),
    createdAt: createdAt(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    maxJoins: integer("max_joins").notNull(),
    joins: integer().notNull().default(0),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("invites_one_live")
      .on(t.groupId)
      .where(sql`${t.revokedAt} is null`),
    check("invites_joins", sql`${t.joins} between 0 and ${t.maxJoins}`),
  ]
)

/** Expenses. A correction is a new row that points to the voided one. */
export const expenses = pgTable(
  "expenses",
  {
    id: uuid().primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull(),
    title: text().notNull(),
    category: text({ enum: CATEGORY_IDS }).notNull(),
    amount: money("amount").notNull(),
    payerNo: smallint("payer_no").notNull(),
    splitMode: text("split_mode", { enum: ["equal", "manual"] }).notNull(),
    authorNo: smallint("author_no").notNull(),
    createdAt: createdAt(),
    /** Previous version of a corrected expense. */
    replacesId: uuid("replaces_id").unique(),
    /** Idempotency key created by the form. */
    key: uuid().notNull(),
  },
  (t) => [
    unique("expenses_id_group").on(t.id, t.groupId),
    unique("expenses_key").on(t.groupId, t.key),
    foreignKey({
      name: "expenses_payer",
      columns: [t.groupId, t.payerNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
    foreignKey({
      name: "expenses_author",
      columns: [t.groupId, t.authorNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
    foreignKey({
      name: "expenses_replaces",
      columns: [t.replacesId, t.groupId],
      foreignColumns: [t.id, t.groupId],
    }),
    check(
      "expenses_title_length",
      sql`char_length(${t.title}) between 1 and ${literal(MAX_TITLE_LENGTH)}`
    ),
    check(
      "expenses_category",
      sql`${t.category} in (${sql.raw(CATEGORY_IDS.map((id) => `'${id}'`).join(", "))})`
    ),
    check("expenses_amount", sql`${t.amount} between 1 and ${literal(MAX_AMOUNT)}`),
    check("expenses_split_mode", sql`${t.splitMode} in ('equal', 'manual')`),
  ]
)

/** Shares of an expense. Their sum equals the amount: checked by a trigger at COMMIT. */
export const expenseShares = pgTable(
  "expense_shares",
  {
    expenseId: uuid("expense_id").notNull(),
    groupId: uuid("group_id").notNull(),
    memberNo: smallint("member_no").notNull(),
    amount: money("amount").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.expenseId, t.memberNo] }),
    index("expense_shares_group").on(t.groupId),
    foreignKey({
      name: "expense_shares_expense",
      columns: [t.expenseId, t.groupId],
      foreignColumns: [expenses.id, expenses.groupId],
    }),
    foreignKey({
      name: "expense_shares_member",
      columns: [t.groupId, t.memberNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
    check("expense_shares_amount", sql`${t.amount} > 0`),
  ]
)

/** Voids of expenses. The primary key makes a second void impossible. */
export const expenseVoids = pgTable(
  "expense_voids",
  {
    expenseId: uuid("expense_id").primaryKey(),
    groupId: uuid("group_id").notNull(),
    authorNo: smallint("author_no").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("expense_voids_group").on(t.groupId),
    foreignKey({
      name: "expense_voids_expense",
      columns: [t.expenseId, t.groupId],
      foreignColumns: [expenses.id, expenses.groupId],
    }),
    foreignKey({
      name: "expense_voids_author",
      columns: [t.groupId, t.authorNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
  ]
)

/** Transfers already made outside the service. Only one of the two sides can record them. */
export const transfers = pgTable(
  "transfers",
  {
    id: uuid().primaryKey().defaultRandom(),
    groupId: uuid("group_id").notNull(),
    fromNo: smallint("from_no").notNull(),
    toNo: smallint("to_no").notNull(),
    amount: money("amount").notNull(),
    authorNo: smallint("author_no").notNull(),
    createdAt: createdAt(),
    /** Idempotency key created by the form. */
    key: uuid().notNull(),
  },
  (t) => [
    unique("transfers_id_group").on(t.id, t.groupId),
    unique("transfers_key").on(t.groupId, t.key),
    foreignKey({
      name: "transfers_from",
      columns: [t.groupId, t.fromNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
    foreignKey({
      name: "transfers_to",
      columns: [t.groupId, t.toNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
    check("transfers_amount", sql`${t.amount} between 1 and ${literal(BALANCE_LIMIT)}`),
    check("transfers_two_sides", sql`${t.fromNo} <> ${t.toNo}`),
    check("transfers_author_side", sql`${t.authorNo} in (${t.fromNo}, ${t.toNo})`),
  ]
)

/** Voids of transfers. */
export const transferVoids = pgTable(
  "transfer_voids",
  {
    transferId: uuid("transfer_id").primaryKey(),
    groupId: uuid("group_id").notNull(),
    authorNo: smallint("author_no").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("transfer_voids_group").on(t.groupId),
    foreignKey({
      name: "transfer_voids_transfer",
      columns: [t.transferId, t.groupId],
      foreignColumns: [transfers.id, transfers.groupId],
    }),
    foreignKey({
      name: "transfer_voids_author",
      columns: [t.groupId, t.authorNo],
      foreignColumns: [memberships.groupId, memberships.memberNo],
    }),
  ]
)
