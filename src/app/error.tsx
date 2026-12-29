"use client"
/**
 * Unexpected failure while rendering a page. Details stay in the server log; the person gets a
 * way to try again.
 *
 * @module app/error
 */
import { CircleAlert } from "lucide-react"
import { Page } from "@/components/layout/page"
import { Button } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { SITE_NAME } from "@/lib/metadata"

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <Page>
      {/* Used only when the title of the page itself could not be read. */}
      <title>{`Ошибка · ${SITE_NAME}`}</title>
      <Empty
        icon={CircleAlert}
        heading="h1"
        title="Не удалось загрузить страницу"
        action={<Button onClick={reset}>Попробовать ещё раз</Button>}
      >
        <p>Данные не потеряны. Попробуйте ещё раз, обычно этого достаточно.</p>
      </Empty>
    </Page>
  )
}
