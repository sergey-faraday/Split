/**
 * Input part of the contract: what the browser sends to every server action.
 *
 * Conventions:
 *
 * - money travels as the text a person typed; the server parses it with the step of the group
 *   (`src/core/money.ts`), so there is exactly one parser;
 * - a member is a join number inside the group (1..20): user ids never leave the server;
 * - `key` is a UUID created when a form opens. A repeated request with the same key and data
 *   returns the first record instead of creating a second one;
 * - unknown fields are dropped, so an author or a group passed in the body is ignored.
 *
 * @module contract/schemas
 */

import { z } from "zod"
import {
  MAX_AMOUNT_INPUT_LENGTH,
  MAX_MEMBERS,
  MAX_NAME_LENGTH,
  MAX_TITLE_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "@/core/limits"
import { cleanLine, hasVisibleText } from "@/lib/text"
import { CATEGORY_IDS } from "./categories"

/** Length in Unicode code points, the unit used by the database and by the password counter. */
const textLength = (text: string) => [...text].length

/** One-line text typed by a person. It must contain something that can be seen. */
const line = (max: number, required: string) =>
  z
    .string()
    .transform(cleanLine)
    .refine(hasVisibleText, required)
    .refine((text) => textLength(text) <= max, `Не больше ${max} знаков`)

/** Raw text of an amount field. The bound only protects the parser from huge strings. */
const amount = z.string().max(MAX_AMOUNT_INPUT_LENGTH * 4, "Слишком длинное число")

const memberNo = z.int().min(1).max(MAX_MEMBERS)

const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "Слишком длинный адрес")
  .pipe(z.email("Введите почту целиком, например dima@example.ru"))

/** Registration. */
export const registerSchema = z.object({
  name: line(MAX_NAME_LENGTH, "Введите имя, под которым вас знают друзья"),
  email,
  password: z
    .string()
    .refine(
      (text) => textLength(text) >= PASSWORD_MIN_LENGTH,
      `Пароль короче ${PASSWORD_MIN_LENGTH} знаков. Добавьте ещё слово`
    )
    .refine(
      (text) => textLength(text) <= PASSWORD_MAX_LENGTH,
      `Не больше ${PASSWORD_MAX_LENGTH} знаков`
    ),
  next: z.string().optional(),
})

/** Sign-in. Length rules are not repeated here: a wrong password is a wrong password. */
export const loginSchema = z.object({
  email,
  password: z
    .string()
    .min(1, "Введите пароль")
    .max(PASSWORD_MAX_LENGTH * 4),
  next: z.string().optional(),
})

/** New group. `key` becomes the id of the group, so a retry finds the group already created. */
export const createGroupSchema = z.object({
  key: z.uuid(),
  name: line(MAX_TITLE_LENGTH, "Введите название группы"),
  countKopecks: z.boolean(),
})

/** Fields shared by a new and a corrected expense. */
const expenseFields = {
  key: z.uuid(),
  title: line(MAX_TITLE_LENGTH, "Введите название расхода"),
  amount,
  category: z.enum(CATEGORY_IDS, "Выберите категорию"),
  payer: memberNo,
  split: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("equal"), members: z.array(memberNo).max(MAX_MEMBERS) }),
    z.object({
      mode: z.literal("manual"),
      shares: z.array(z.object({ member: memberNo, amount })).max(MAX_MEMBERS),
    }),
  ]),
}

/** New expense. */
export const addExpenseSchema = z.object({ groupId: z.uuid(), ...expenseFields })

/** Correction: voids the previous version and creates a new one linked to it. */
export const reviseExpenseSchema = z.object({
  groupId: z.uuid(),
  expenseId: z.uuid(),
  ...expenseFields,
})

/** Void of an expense. */
export const voidExpenseSchema = z.object({ groupId: z.uuid(), expenseId: z.uuid() })

/**
 * Mark of a transfer that has already been made outside the service.
 *
 * `plan`: saved only if the current plan has a row with the same sides and amount, otherwise
 * `plan_changed`. `actual`: the person states a fact, the plan is not consulted.
 *
 * `lastSeen` is the newest transfer that the form knew about. When the same transfer was marked
 * after it, by the other side for example, the answer is `possible_duplicate`. The person
 * confirms a second one by sending the id of the duplicate as `lastSeen`.
 */
export const markTransferSchema = z.object({
  groupId: z.uuid(),
  key: z.uuid(),
  kind: z.enum(["plan", "actual"]),
  from: memberNo,
  to: memberNo,
  amount,
  lastSeen: z.uuid().nullable().default(null),
})

/** Void of a transfer. */
export const voidTransferSchema = z.object({ groupId: z.uuid(), transferId: z.uuid() })

/** New invite link instead of `previous`. A repeated request finds it replaced already. */
export const reissueInviteSchema = z.object({ groupId: z.uuid(), previous: z.uuid() })

/** Token from the fragment of an invite link. */
export const openInviteSchema = z.object({ token: z.string().regex(/^[\w-]{1,200}$/) })

/** Decision about the invite shown on the page. Another tab may have opened a different one. */
export const inviteSchema = z.object({ invite: z.uuid() })

/** Sign-out. `invite`: the one shown on the page, to come back to it with another account. */
export const logoutSchema = z.object({ invite: z.uuid().optional() }).optional()

/** What the browser sends for a new expense. */
export type AddExpenseInput = z.input<typeof addExpenseSchema>
/** What the browser sends for a mark of a transfer. */
export type MarkTransferInput = z.input<typeof markTransferSchema>
