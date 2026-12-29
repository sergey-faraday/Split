/**
 * Error part of the contract: stable codes for programs, Russian messages for people.
 *
 * Every refusal a server action can return is listed here. The form reuses the same function for
 * checks it makes before sending, so the browser and the server always say the same thing.
 *
 * Refused access is deliberately absent: outsiders and members without the right get HTTP 404
 * and learn nothing about the record.
 *
 * @module contract/errors
 */

import type { CoreErrorCode } from "@/core/errors"
import {
  BALANCE_LIMIT,
  MAX_ACTIVE_EXPENSES,
  MAX_ACTIVE_TRANSFERS,
  MAX_AMOUNT,
} from "@/core/limits"
import { STEP_KOPECK, type AmountStep } from "@/core/money"
import { formatMoney } from "@/lib/format"
import { FORMS, plural } from "@/lib/plural"

/** Refusals that appear outside the calculation core. */
type AppErrorCode =
  | "validation"
  | "not_a_member"
  | "self_transfer"
  | "plan_changed"
  | "possible_duplicate"
  | "already_voided"
  | "expenses_quota"
  | "transfers_quota"
  | "key_reused"
  | "invite_invalid"
  | "invite_changed"
  | "invite_missing"
  | "group_full"
  | "email_taken"
  | "bad_credentials"
  | "too_many_attempts"
  | "too_many_requests"
  | "session_changed"
  | "forbidden_origin"

/** Any code that a server action can return. */
export type ErrorCode = CoreErrorCode | AppErrorCode

/** Values that some messages mention. */
export interface ErrorContext {
  /** Amount step of the group: decides how money looks in the text. */
  step?: AmountStep
  /** Minutes left until the action is available again. */
  minutes?: number
  /** The amount belongs to a transfer: a row of the plan may be larger than the cap. */
  orPlan?: boolean
}

/** Number with thousands separated by NBSP. */
const count = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, "\u00a0")

/** Turns an error code into a sentence that says what happened and how to fix it. */
export function describeError(code: ErrorCode, context: ErrorContext = {}): string {
  const step = context.step ?? STEP_KOPECK
  switch (code) {
    case "empty":
      return "Введите сумму"
    case "type":
    case "format":
      return step === STEP_KOPECK
        ? "Введите число, например 1\u00a0500 или 1\u00a0500,50"
        : "Введите число, например 1\u00a0500"
    case "too_long":
      return "Слишком длинное число. Проверьте сумму"
    case "negative":
    case "negative_share":
    case "non_positive":
      return "Сумма должна быть больше нуля"
    case "precision":
      return "Копеек может быть не больше двух знаков"
    case "kopecks_not_allowed":
      return "В этой группе суммы без копеек. Введите целое число рублей"
    case "too_large":
      return `Сумма больше предела. Введите не больше ${formatMoney(MAX_AMOUNT, step)}${context.orPlan ? " или точную сумму из плана" : ""}`
    case "too_small":
      return step === STEP_KOPECK
        ? "На каждого приходится меньше копейки. Увеличьте сумму или уберите участников"
        : "На каждого приходится меньше рубля. Увеличьте сумму или уберите участников"
    case "no_participants":
      return "Выберите, между кем делить расход"
    case "duplicate_participant":
      return "Участник указан дважды"
    case "shares_mismatch":
      return "Доли не сходятся с суммой расхода"
    case "balance_limit":
      return `Операция отклонена: после неё баланс участника превысил бы ${formatMoney(BALANCE_LIMIT, step)}`
    case "too_many_balances":
      return "В группе слишком много участников для расчёта"
    case "validation":
      return "Проверьте поля формы"
    case "not_a_member":
      return "Выберите участника этой группы"
    case "self_transfer":
      return "Отправитель и получатель должны быть разными"
    case "plan_changed":
      return "План переводов изменился. Ничего не сохранено"
    case "possible_duplicate":
      return "Пока форма была открыта, такой же перевод уже отметили. Ничего не сохранено"
    case "already_voided":
      return "Запись уже отменена или исправлена"
    case "expenses_quota":
      return `В группе уже ${count(MAX_ACTIVE_EXPENSES)} действующих расходов. Отмените ненужный, чтобы добавить новый`
    case "transfers_quota":
      return `В группе уже ${count(MAX_ACTIVE_TRANSFERS)} действующих переводов. Отмените ненужный, чтобы отметить новый`
    case "key_reused":
      return "Эта форма уже отправлена с другими данными. Обновите страницу и заполните форму заново"
    case "invite_invalid":
      return "Ссылка больше не действует. Попросите у создателя группы новую"
    case "invite_changed":
      return "В этом браузере открыто другое приглашение. Откройте нужную ссылку ещё раз"
    case "invite_missing":
      return "Приглашение в этом браузере уже закрыто. Возможно, вы вступили в другой вкладке: проверьте «Мои группы». Если нет, откройте ссылку ещё раз"
    case "group_full":
      return "Группа заполнена. Вступить нельзя"
    case "email_taken":
      return "С этой почтой уже есть учётная запись. Войдите или укажите другую почту"
    case "bad_credentials":
      return "Почта и пароль не подходят друг к другу. Проверьте их и войдите ещё раз"
    case "too_many_attempts":
      return `Слишком много неудачных попыток. Войти можно через ${plural(context.minutes ?? 1, FORMS.minute)}`
    case "too_many_requests":
      return `Слишком много запросов подряд. Повторите через ${plural(context.minutes ?? 1, FORMS.minute)}`
    case "session_changed":
      return "В этом браузере вошли в другую учётную запись. Обновите страницу и проверьте, от чьего имени действуете"
    case "forbidden_origin":
      return "Запрос пришёл с другого сайта и отклонён"
  }
}
