/**
 * `/login`: sign-in. `?next=` keeps the page a visitor wanted to open; only addresses of this
 * site are accepted.
 *
 * @module app/login/page
 */
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { LoginForm } from "@/components/domain/access/auth-forms"
import { Page, PageTitle } from "@/components/layout/page"
import { ButtonLink } from "@/components/ui/button"
import { publicPage } from "@/lib/metadata"
import { localPath, paths } from "@/lib/paths"
import { getUser } from "@/server/auth/session"

/**
 * A link to a group shared in a chat also ends here. Its preview is the same for any address, so
 * it does not tell whether the group exists.
 */
export async function generateMetadata({
  searchParams,
}: PageProps<"/login">): Promise<Metadata> {
  const toGroup = localPath((await searchParams).next)?.startsWith("/g/")
  return publicPage({
    title: "Вход",
    preview: toGroup ? "Группа совместных расходов" : undefined,
    description: toGroup
      ? "Расходы, балансы и переводы видят только участники группы. Войдите, чтобы открыть."
      : "Войдите, чтобы увидеть свои группы: расходы, балансы и кто кому сколько должен.",
    path: paths.login,
  })
}

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const next = localPath((await searchParams).next)
  if (await getUser()) redirect(next ?? paths.groups)
  const query = next ? `?next=${encodeURIComponent(next)}` : ""
  return (
    <Page
      width="form"
      action={
        <ButtonLink href={`${paths.register}${query}`} variant="soft" size="sm">
          Регистрация
        </ButtonLink>
      }
    >
      <PageTitle back={{ href: paths.home, label: "на главную" }}>Вход</PageTitle>
      <LoginForm next={next ?? undefined} />
      <ButtonLink href={`${paths.register}${query}`} variant="soft" className="-mt-4">
        Зарегистрироваться
      </ButtonLink>
    </Page>
  )
}
