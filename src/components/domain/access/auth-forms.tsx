"use client"
/**
 * Sign-in and registration forms.
 *
 * @module components/domain/access/auth-forms
 */

import { Eye, EyeOff } from "lucide-react"
import { useState } from "react"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, Input, type ControlProps } from "@/components/ui/field"
import type { ActionError } from "@/contract/result"
import { MAX_NAME_LENGTH, PASSWORD_MIN_LENGTH } from "@/core/limits"
import { formProps, useAction, useFocusOnError } from "@/hooks/use-action"
import { login, register } from "@/server/actions/auth"

const text = (data: FormData, name: string) => String(data.get(name) ?? "")

/** Password field that can show what is typed. */
function PasswordInput(props: ControlProps & { autoComplete: string }) {
  const [visible, setVisible] = useState(false)
  return (
    <span className="relative block">
      <Input
        {...props}
        name="password"
        type={visible ? "text" : "password"}
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="go"
        className="pr-14"
      />
      <Button
        variant="soft"
        size="icon"
        aria-pressed={visible}
        aria-controls={props.id}
        aria-label="Показать символы"
        className="absolute top-[3px] right-[3px]"
        onClick={() => setVisible((value) => !value)}
      >
        {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </Button>
    </span>
  )
}

/** Field for the e-mail address, the login of an account. */
function EmailField({ error }: { error?: string }) {
  return (
    <Field id="email" label="Почта" error={error}>
      {(control) => (
        <Input
          {...control}
          name="email"
          type="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
        />
      )}
    </Field>
  )
}

/** Message that does not belong to one field. */
function FormError({ error, lost }: { error: ActionError | null; lost: boolean }) {
  if (lost) return <Alert tone="error" title="Сервер не ответил. Попробуйте ещё раз" />
  if (!error || error.fields) return null
  return <Alert tone="error" title={error.message} />
}

/** Sign-in. `next` is the page to open afterwards; the server accepts only local addresses. */
export function LoginForm({ next }: { next?: string }) {
  const { run, pending, error, lost } = useAction(login)
  const ref = useFocusOnError(error)
  const submit = (data: FormData) =>
    run({ email: text(data, "email"), password: text(data, "password"), next })
  return (
    <form ref={ref} {...formProps(submit)} className="flex flex-col gap-5">
      <EmailField error={error?.fields?.email} />
      <Field id="password" label="Пароль" error={error?.fields?.password}>
        {(control) => <PasswordInput {...control} autoComplete="current-password" />}
      </Field>
      <FormError error={error} lost={lost} />
      <Button type="submit" pending={pending}>
        Войти
      </Button>
    </form>
  )
}

/** Registration. The person is signed in right away. */
export function RegisterForm({ next }: { next?: string }) {
  const { run, pending, error, lost } = useAction(register)
  const ref = useFocusOnError(error)
  const submit = (data: FormData) =>
    run({
      name: text(data, "name"),
      email: text(data, "email"),
      password: text(data, "password"),
      next,
    })
  return (
    <form ref={ref} {...formProps(submit)} className="flex flex-col gap-5">
      <Field
        id="name"
        label="Имя"
        hint="Его увидят участники ваших групп"
        error={error?.fields?.name}
      >
        {(control) => (
          <Input
            {...control}
            name="name"
            autoComplete="name"
            maxLength={MAX_NAME_LENGTH}
            enterKeyHint="next"
          />
        )}
      </Field>
      <EmailField error={error?.fields?.email} />
      <Field
        id="password"
        label="Пароль"
        hint={`Не короче ${PASSWORD_MIN_LENGTH} знаков. Проще всего взять несколько слов подряд`}
        error={error?.fields?.password}
      >
        {(control) => <PasswordInput {...control} autoComplete="new-password" />}
      </Field>
      <FormError error={error} lost={lost} />
      <Button type="submit" pending={pending}>
        Зарегистрироваться
      </Button>
    </form>
  )
}
