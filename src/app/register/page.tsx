/**
 * `/register`: registration. Passes `?next=` on in the same way as the sign-in page.
 *
 * @module app/register/page
 */
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { RegisterForm } from "@/components/domain/access/auth-forms"
import { Page, PageTitle } from "@/components/layout/page"
import { ButtonLink } from "@/components/ui/button"
import { publicPage } from "@/lib/metadata"
import { localPath, paths } from "@/lib/paths"
import { getUser } from "@/server/auth/session"

export const metadata: Metadata = publicPage({
  title: "Регистрация",
  description:
    "Нужны только имя, почта и пароль. Потом создайте группу или вступите по ссылке-приглашению.",
  path: paths.register,
})

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const next = localPath((await searchParams).next)
  if (await getUser()) redirect(next ?? paths.groups)
  const query = next ? `?next=${encodeURIComponent(next)}` : ""
  return (
    <Page
      width="form"
      action={
        <ButtonLink href={`${paths.login}${query}`} variant="soft" size="sm">
          Войти
        </ButtonLink>
      }
    >
      <PageTitle back={{ href: paths.home, label: "на главную" }}>Регистрация</PageTitle>
      <RegisterForm next={next ?? undefined} />
      <ButtonLink href={`${paths.login}${query}`} variant="soft" className="-mt-4">
        Уже есть аккаунт
      </ButtonLink>
    </Page>
  )
}
