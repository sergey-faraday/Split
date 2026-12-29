"use client"
/**
 * Form of a new group.
 *
 * @module components/domain/access/group-form
 */

import { useState } from "react"
import { Alert } from "@/components/ui/alert"
import { Button, TextLink } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/choice"
import { Field, Input } from "@/components/ui/field"
import { MAX_TITLE_LENGTH } from "@/core/limits"
import { formProps, useAction, useFocusOnError } from "@/hooks/use-action"
import { paths } from "@/lib/paths"
import { createGroup } from "@/server/actions/groups"
import { LostResponse } from "@/components/domain/shared/lost-response"

/** Name and the choice between whole roubles and kopecks. */
export function GroupForm() {
  const [key] = useState(() => crypto.randomUUID())
  const { run, retry, pending, error, lost, switched } = useAction(createGroup)
  const ref = useFocusOnError(error)
  const submit = (data: FormData) => {
    // Disabled fields are absent from the form data: the saved input is sent again as it was.
    if (lost) return retry()
    run({
      key,
      name: String(data.get("name") ?? ""),
      countKopecks: data.get("countKopecks") === "on",
    })
  }
  return (
    <form ref={ref} {...formProps(submit)} className="flex flex-col gap-5">
      <fieldset disabled={pending || lost} className="flex min-w-0 flex-col gap-5">
        <Field id="name" label="Название группы" error={error?.fields?.name}>
          {(control) => (
            <Input
              {...control}
              name="name"
              maxLength={MAX_TITLE_LENGTH}
              autoComplete="off"
              enterKeyHint="done"
              placeholder="Например, поездка в Минск"
            />
          )}
        </Field>
        <div>
          <label className="flex min-h-11 items-center gap-3 font-medium">
            <Checkbox name="countKopecks" aria-describedby="kopecks-hint" />
            Считать копейки
          </label>
          <p id="kopecks-hint" className="mt-1 text-sm text-muted-foreground">
            С галкой все суммы в группе пишутся с двумя знаками после запятой: 2 000,00 ₽.
            Без галки копеек нет нигде: 2 000 ₽, суммы вводятся в целых рублях. После
            создания группы изменить это нельзя.
          </p>
        </div>
      </fieldset>
      {lost && (
        <LostResponse switched={switched} leaving="появилась ли группа в списке" />
      )}
      {error && !error.fields && <Alert tone="error" title={error.message} />}
      <Button type="submit" pending={pending}>
        {lost ? "Проверить" : "Создать группу"}
      </Button>
      {/* While the request is on its way there is nothing to cancel, see ExpensePanel. */}
      <div className="flex min-h-11 items-center self-center text-sm">
        {!pending && (
          <TextLink href={paths.groups} className="flex min-h-11 items-center">
            {lost ? "Уйти без проверки" : "Отмена"}
          </TextLink>
        )}
      </div>
    </form>
  )
}
