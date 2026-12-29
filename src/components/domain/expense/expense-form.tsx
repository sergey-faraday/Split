"use client"
/**
 * Form of a new expense and of a correction.
 *
 * @module components/domain/expense/expense-form
 */

import { useRouter } from "next/navigation"
import { useState } from "react"
import { Alert } from "@/components/ui/alert"
import { Segments } from "@/components/ui/choice"
import { TextLink } from "@/components/ui/button"
import { Field, FieldSet, Input, NativeSelect } from "@/components/ui/field"
import { CATEGORY_IDS, CATEGORY_LABELS, type CategoryId } from "@/contract/categories"
import type { AddExpenseInput } from "@/contract/schemas"
import type { ExpenseView } from "@/contract/views"
import { MAX_TITLE_LENGTH } from "@/core/limits"
import type { AmountStep } from "@/core/money"
import type { MemberNo } from "@/core/split"
import { formProps, useAction, useFocusOnError } from "@/hooks/use-action"
import { announce } from "@/lib/announce"
import { formatAmountInput } from "@/lib/format"
import { paths } from "@/lib/paths"
import { addExpense, reviseExpense } from "@/server/actions/ledger"
import { AmountInput } from "@/components/domain/shared/amount-input"
import { CategoryDisc } from "./category"
import { checkDraft, type ExpenseDraft } from "./expense-draft"
import { ExpensePanel } from "./expense-panel"
import { LostResponse } from "@/components/domain/shared/lost-response"
import { MemberAvatar, nameWithYou, type People } from "@/components/domain/shared/member"
import { EqualSplit, ManualSplit } from "./split-editor"

const MODES = [
  { value: "equal", label: "Поровну" },
  { value: "manual", label: "Вручную" },
] as const

/** Values of a new form, or of the expense that is being corrected. */
function initialDraft(people: People, expense?: ExpenseView): ExpenseDraft {
  if (!expense) {
    return {
      title: "",
      amount: "",
      category: null,
      payer: people.me,
      mode: "equal",
      members: people.members.map((member) => member.no),
      shares: {},
    }
  }
  return {
    title: expense.title,
    amount: formatAmountInput(expense.amount),
    category: expense.category,
    payer: expense.payer,
    mode: expense.splitMode,
    members: expense.shares.map((share) => share.member),
    shares:
      expense.splitMode === "manual"
        ? Object.fromEntries(
            expense.shares.map((share) => [share.member, formatAmountInput(share.amount)])
          )
        : {},
  }
}

/** Converts the draft into the input of the action. */
function toInput(draft: ExpenseDraft): Omit<AddExpenseInput, "groupId" | "key"> {
  return {
    title: draft.title,
    amount: draft.amount,
    category: draft.category!,
    payer: draft.payer,
    split:
      draft.mode === "equal"
        ? { mode: "equal", members: draft.members }
        : {
            mode: "manual",
            shares: Object.entries(draft.shares)
              .filter(([, amount]) => amount.trim() !== "")
              .map(([member, amount]) => ({ member: Number(member), amount })),
          },
  }
}

/**
 * The form. Checks run in the browser with the functions of the core and again on the server.
 * Messages appear after the first attempt to save, then follow the typing.
 *
 * From the first press until the answer the values do not change: what is on the screen is exactly
 * what may have been saved.
 *
 * @param props.expense - Expense to correct. Without it a new one is created.
 */
export function ExpenseForm({
  groupId,
  people,
  step,
  expense,
}: {
  groupId: string
  people: People
  step: AmountStep
  expense?: ExpenseView
}) {
  const router = useRouter()
  const [key] = useState(() => crypto.randomUUID())
  const [draft, setDraft] = useState(() => initialDraft(people, expense))
  const [attempts, setAttempts] = useState(0)

  const finish = (id: string) => {
    router.push(expense ? paths.expense(groupId, id) : paths.group(groupId))
    announce(expense ? "Расход исправлен" : "Расход сохранён")
  }
  const add = useAction(addExpense, ({ id }) => finish(id))
  const revise = useAction(reviseExpense, ({ id }) => finish(id))
  const save = expense ? revise : add
  const frozen = save.pending || save.lost

  const check = checkDraft(draft, step)
  const errors = { ...(attempts > 0 && check.errors), ...save.error?.fields }
  const form = useFocusOnError(save.error ?? attempts)

  const change = (part: Partial<ExpenseDraft>) => {
    if (frozen) return
    setDraft((current) => ({ ...current, ...part }))
    save.reset()
  }

  const submit = () => {
    if (save.lost) return save.retry()
    setAttempts((count) => count + 1)
    if (Object.keys(check.errors).length > 0) return
    const input = { groupId, key, ...toInput(draft) }
    if (expense) revise.run({ ...input, expenseId: expense.id })
    else add.run(input)
  }

  return (
    <form
      ref={form}
      {...formProps(submit)}
      className="flex flex-1 flex-col gap-5 md:grid md:grid-cols-2 md:items-start md:gap-0"
    >
      <fieldset
        disabled={frozen}
        className="flex min-w-0 flex-col gap-5 md:pr-8 lg:pr-12"
      >
        <Field id="amount" label="Сумма, ₽" error={errors.amount}>
          {(control) => (
            <AmountInput
              {...control}
              name="amount"
              step={step}
              large
              enterKeyHint="next"
              placeholder="0"
              value={draft.amount}
              onChange={(amount) => change({ amount })}
            />
          )}
        </Field>
        <Field id="title" label="Название" error={errors.title}>
          {(control) => (
            <Input
              {...control}
              name="title"
              maxLength={MAX_TITLE_LENGTH}
              autoComplete="off"
              enterKeyHint="next"
              placeholder="Например, ужин"
              value={draft.title}
              onChange={(event) => change({ title: event.target.value })}
            />
          )}
        </Field>
        <div className="grid gap-5 lg:grid-cols-2 lg:gap-4">
          <Field id="category" label="Категория" error={errors.category}>
            {(control) => (
              <NativeSelect
                {...control}
                name="category"
                icon={draft.category && <CategoryDisc id={draft.category} size="sm" />}
                value={draft.category ?? ""}
                onChange={(event) =>
                  change({ category: event.target.value as CategoryId })
                }
              >
                <option value="" disabled hidden>
                  Выберите
                </option>
                {CATEGORY_IDS.map((id) => (
                  <option key={id} value={id}>
                    {CATEGORY_LABELS[id]}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field id="payer" label="Плательщик" error={errors.payer}>
            {(control) => (
              <NativeSelect
                {...control}
                name="payer"
                icon={<MemberAvatar people={people} no={draft.payer} size="sm" />}
                value={draft.payer}
                onChange={(event) =>
                  change({ payer: Number(event.target.value) as MemberNo })
                }
              >
                {people.members.map((member) => (
                  <option key={member.no} value={member.no}>
                    {nameWithYou(people, member.no)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
        <FieldSet legend="Как разделить">
          <Segments
            name="mode"
            value={draft.mode}
            options={MODES}
            onChange={(mode) => change({ mode: mode as ExpenseDraft["mode"] })}
          />
        </FieldSet>
      </fieldset>
      {/* On a phone this column dissolves, so the panel sticks to the bottom of the whole form. */}
      <div className="contents md:flex md:flex-col md:gap-5 md:border-l md:pl-8 lg:pl-12">
        <fieldset disabled={frozen} className="min-w-0">
          {draft.mode === "equal" ? (
            <EqualSplit
              people={people}
              step={step}
              draft={draft}
              shares={check.shares}
              error={errors.split}
              onChange={(members) => change({ members })}
            />
          ) : (
            <ManualSplit
              people={people}
              step={step}
              draft={draft}
              errors={errors}
              onChange={(shares) => change({ shares })}
            />
          )}
        </fieldset>
        {expense && (
          <Alert>
            <p>
              Прежняя запись останется в истории с пометкой «Исправлен», балансы
              пересчитаются.
            </p>
          </Alert>
        )}
        <ExpensePanel
          step={step}
          check={check}
          manual={draft.mode === "manual"}
          error={draft.mode === "manual" ? errors.split : undefined}
          label={
            save.lost
              ? "Проверить"
              : expense
                ? "Сохранить исправление"
                : "Сохранить расход"
          }
          pending={save.pending}
          lost={save.lost}
          cancelHref={expense ? paths.expense(groupId, expense.id) : paths.group(groupId)}
        >
          {save.lost && (
            <LostResponse
              switched={save.switched}
              leaving="появился ли расход в истории группы"
            />
          )}
          {save.error && !save.error.fields && (
            <Alert tone="error" title={save.error.message}>
              <p>Ничего не сохранено.</p>
              {expense && save.error.code === "already_voided" && (
                <TextLink href={paths.expense(groupId, expense.id)}>
                  Открыть запись, чтобы увидеть, что с ней стало
                </TextLink>
              )}
            </Alert>
          )}
        </ExpensePanel>
      </div>
    </form>
  )
}
