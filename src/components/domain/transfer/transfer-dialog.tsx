"use client"
/**
 * Dialog that records a transfer already made outside the service.
 *
 * @module components/domain/transfer/transfer-dialog
 */

import { useId, useState, type FormEvent } from "react"
import { Alert } from "@/components/ui/alert"
import { Button, TextButton } from "@/components/ui/button"
import { Dialog } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import type { MarkTransferInput } from "@/contract/schemas"
import { matchesPlan } from "@/core/ledger"
import type { ActionState } from "@/hooks/use-action"
import { readTransferAmount } from "@/lib/amount-field"
import { formatAmountInput, formatMoney } from "@/lib/format"
import { AmountInput } from "@/components/domain/shared/amount-input"
import { LostResponse } from "@/components/domain/shared/lost-response"
import { MemberAvatar, Pair } from "@/components/domain/shared/member"
import { excessOf, type TransferContext, type TransferPreset } from "./transfer-context"
import { TransferPreview, TransferWarnings } from "./transfer-preview"
import { DuplicateFound, PlanChanged } from "./transfer-refusals"
import { TransferSides, type Sides } from "./transfer-sides"

/** What is being recorded. `repeat`: a second transfer like the one already marked. */
const DESCRIPTIONS = {
  plan: "По рекомендации, сумма из плана переводов",
  actual: "Фактическая сумма, она может отличаться от плана",
  repeat: "Ещё один такой же перевод, вы подтвердили, что он второй",
}

/** Text of the main button: it always repeats what will be saved. */
function submitLabel(
  kind: "plan" | "actual",
  excess: boolean,
  sum: string | null
): string {
  if (sum === null) return "Отметить перевод"
  if (kind === "plan") return `Отметить перевод: ${sum}`
  return excess ? `Всё равно отметить: ${sum}` : `Записать фактический перевод: ${sum}`
}

/**
 * The form of a transfer.
 *
 * While the amount equals the plan row, the mark is sent as `plan` and the server compares it
 * with the current plan. Any other amount or pair is a fact stated by the person: `actual`.
 *
 * From the first press until the answer the fields are frozen: what is on the screen is exactly
 * what may have been saved.
 *
 * @param props.save - Request of the page. It outlives the dialog, see `TransferHost`.
 */
export function TransferDialog({
  open,
  onClose,
  context,
  preset,
  lastSeen,
  save,
}: {
  open: boolean
  onClose: () => void
  context: TransferContext
  preset?: TransferPreset
  lastSeen: string | null
  save: ActionState<MarkTransferInput, { id: string }>
}) {
  const { step } = context
  const id = useId()
  const [key] = useState(() => crypto.randomUUID())
  const [row, setRow] = useState(preset)
  const [sides, setSides] = useState<Sides>(
    preset ?? {
      from: context.me,
      to: context.members.find((member) => member.no !== context.me)?.no ?? context.me,
    }
  )
  const [text, setText] = useState(preset ? formatAmountInput(preset.amount) : "")
  const [submitted, setSubmitted] = useState(false)
  /** What the last request said, so that a lost answer is explained by it and not by the plan. */
  const [sent, setSent] = useState<keyof typeof DESCRIPTIONS>("actual")
  /** Newest transfer the person knows about: a confirmed duplicate is not asked about again. */
  const [seen, setSeen] = useState(lastSeen)
  const frozen = save.pending || save.lost

  const plan = row ? [...context.plan, row] : context.plan
  const { amount, error: amountError } = readTransferAmount(text, plan, sides, step)
  const transfer = amount === null ? null : { ...sides, amount }
  const kind = row && transfer && matchesPlan([row], transfer) ? "plan" : "actual"
  const money = (value: number) => formatMoney(value, step)

  const send = (input: {
    kind: "plan" | "actual"
    amount: string
    lastSeen?: string
  }) => {
    setSent(input.lastSeen ? "repeat" : input.kind)
    save.run({ groupId: context.groupId, key, lastSeen: seen, ...sides, ...input })
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (save.lost) return save.retry()
    setSubmitted(true)
    if (transfer) send({ kind, amount: text })
    else event.currentTarget.querySelector<HTMLElement>("[name=amount]")?.focus()
  }

  if (save.error?.code === "plan_changed") {
    return (
      <PlanChanged
        open={open}
        onClose={onClose}
        pending={save.pending}
        context={context}
        sides={sides}
        amount={amount}
        plan={save.error.plan ?? []}
        onAccept={(next) => {
          // The form keeps up with what is sent: if the answer is lost, it shows the right sum.
          setRow(next)
          setText(formatAmountInput(next.amount))
          send({ kind: "plan", amount: formatAmountInput(next.amount) })
        }}
        onEdit={(next) => {
          setRow(next)
          save.reset()
        }}
      />
    )
  }
  if (save.error?.duplicate) {
    const { duplicate } = save.error
    return (
      <DuplicateFound
        open={open}
        onClose={onClose}
        pending={save.pending}
        context={context}
        sides={sides}
        duplicate={duplicate}
        onRepeat={() => {
          // The plan row is paid by the first transfer. Should the second one be refused, the
          // form must neither recommend that row nor ask about the same duplicate again.
          setRow(undefined)
          setSeen(duplicate.id)
          send({ kind: "actual", amount: text, lastSeen: duplicate.id })
        }}
      />
    )
  }

  const fieldError = save.error?.fields?.amount ?? (submitted ? amountError : undefined)
  const excess = transfer !== null && excessOf(context, transfer) > 0
  return (
    <Dialog
      open={open}
      onClose={onClose}
      locked={save.pending}
      title={preset ? "Отметить перевод" : "Отметить другой перевод"}
      description={DESCRIPTIONS[frozen ? sent : kind]}
      footer={
        <>
          <Button type="submit" form={id} pending={save.pending}>
            {save.lost
              ? "Проверить"
              : submitLabel(kind, excess, amount === null ? null : money(amount))}
          </Button>
          <TextButton
            className="min-h-11 self-center text-sm keyboard:hidden"
            disabled={save.pending}
            onClick={onClose}
          >
            Отмена
          </TextButton>
        </>
      }
    >
      <form id={id} noValidate onSubmit={submit} className="flex flex-col gap-4">
        {preset ? (
          <p className="flex items-center gap-3 text-lg font-semibold">
            <MemberAvatar people={context} no={sides.from} />
            <span className="min-w-0 flex-1 wrap-anywhere">
              <Pair people={context} from={sides.from} to={sides.to} plain />
            </span>
            <MemberAvatar people={context} no={sides.to} />
          </p>
        ) : (
          <TransferSides
            people={context}
            sides={sides}
            disabled={frozen}
            onChange={(next) => {
              setSides(next)
              save.reset()
            }}
          />
        )}
        <Field
          id={`${id}-amount`}
          label="Сумма перевода, ₽"
          error={fieldError}
          hint={
            <>
              {row &&
                (!frozen || sent === "plan") &&
                `По рекомендации: ${money(row.amount)}. `}
              После отметки пересчитаем, кто кому сколько должен.
            </>
          }
        >
          {(control) => (
            <AmountInput
              {...control}
              name="amount"
              step={step}
              large
              value={text}
              readOnly={frozen}
              enterKeyHint="done"
              onChange={(value) => {
                setText(value)
                save.reset()
              }}
            />
          )}
        </Field>
      </form>
      {save.lost && <LostResponse switched={save.switched} />}
      {save.error && !save.error.fields?.amount && (
        <Alert tone="error" title={save.error.message}>
          <p>Ничего не сохранено.</p>
        </Alert>
      )}
      {transfer && !save.lost && (
        <>
          <TransferWarnings context={context} transfer={transfer} />
          <TransferPreview context={context} transfer={transfer} />
        </>
      )}
      <Alert>
        <p>
          Сервис деньги не переводит. Отметьте перевод после того, как отправили деньги
          сами: через банк или наличными.
        </p>
        <p>Отменить отметку можно в разделе «История».</p>
      </Alert>
    </Dialog>
  )
}
