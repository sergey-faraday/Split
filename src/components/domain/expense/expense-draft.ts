/**
 * Values of the expense form and their check. Pure functions: tested without a browser.
 *
 * @module components/domain/expense/expense-draft
 */

import type { CategoryId } from "@/contract/categories"
import type { AmountStep } from "@/core/money"
import { splitEqual, type MemberNo, type Shares } from "@/core/split"
import { attempt, readAmount, readShare } from "@/lib/amount-field"
import { formatMoney } from "@/lib/format"
import { hasVisibleText } from "@/lib/text"

/** What the person has typed so far. Money stays text until it is checked. */
export interface ExpenseDraft {
  title: string
  amount: string
  category: CategoryId | null
  payer: MemberNo
  mode: "equal" | "manual"
  /** Participants of the equal split. */
  members: MemberNo[]
  /** Texts of the manual split by member. */
  shares: Record<MemberNo, string>
}

/** Result of the check. */
export interface DraftCheck {
  /** Amount in kopecks, `null` while the field is empty or wrong. */
  amount: number | null
  /** Exact shares of the equal split, when they can be calculated. */
  shares: Shares | null
  /** Sum of all shares, `null` while one of them is wrong: a remainder would be a guess. */
  assigned: number | null
  /** Messages by field: `title`, `amount`, `category`, `split`, `shares.<member>`. */
  errors: Record<string, string>
}

/** Checks the whole draft and calculates what the form shows while typing. */
export function checkDraft(draft: ExpenseDraft, step: AmountStep): DraftCheck {
  const errors: Record<string, string> = {}
  if (!hasVisibleText(draft.title)) errors.title = "Введите название расхода"
  if (!draft.category) errors.category = "Выберите категорию"
  const { amount, error } = readAmount(draft.amount, step)
  if (error) errors.amount = error

  if (draft.mode === "equal") {
    if (draft.members.length === 0) errors.split = "Выберите, между кем делить расход"
    if (amount === null || draft.members.length === 0) {
      return { amount, shares: null, assigned: 0, errors }
    }
    const split = attempt(() => splitEqual(amount, draft.members, draft.payer, step), {
      step,
    })
    if ("error" in split) errors.split = split.error
    const shares = "value" in split ? split.value : null
    return { amount, shares, assigned: shares ? amount : 0, errors }
  }

  let assigned = 0
  let readable = true
  for (const [member, text] of Object.entries(draft.shares)) {
    const share = readShare(text, step)
    if (share.error) {
      errors[`shares.${member}`] = share.error
      readable = false
    }
    assigned += share.amount ?? 0
  }
  // The wrong share is the only thing to correct now, the sum is compared after that.
  if (!readable) return { amount, shares: null, assigned: null, errors }
  if (assigned === 0) {
    errors.split = "Укажите сумму хотя бы для одного участника"
  } else if (amount !== null && assigned !== amount) {
    const difference = formatMoney(Math.abs(amount - assigned), step)
    errors.split =
      assigned < amount
        ? `Доли не сходятся с суммой расхода. Распределите ещё ${difference}`
        : `Доли не сходятся с суммой расхода. Уберите лишние ${difference}`
  }
  return { amount, shares: null, assigned, errors }
}
