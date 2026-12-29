/**
 * One answer for a missing page and for refused access: it must not reveal which one it is.
 *
 * @module app/not-found
 */
import type { Metadata } from "next"
import { Lock } from "lucide-react"
import { Page } from "@/components/layout/page"
import { ButtonLink } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { paths } from "@/lib/paths"

/** No preview: the page is built in advance, before the address of the site is known. */
export const metadata: Metadata = {
  title: "Страница не найдена",
  openGraph: null,
  twitter: null,
}

export default function NotFound() {
  return (
    <Page>
      <Empty
        icon={Lock}
        heading="h1"
        title="Страница не найдена"
        action={<ButtonLink href={paths.groups}>К моим группам</ButtonLink>}
      >
        <p>
          Такой страницы нет, или она открыта только участникам группы. Если вас звали в
          группу, попросите ссылку-приглашение.
        </p>
      </Empty>
    </Page>
  )
}
