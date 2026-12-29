/**
 * `/`: landing page with the example of the assignment. People who are signed in go straight to
 * their groups.
 *
 * @module app/page
 */
import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Money } from "@/components/domain/shared/money"
import { gutter, Page, Section } from "@/components/layout/page"
import { ButtonLink, TextLink } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { List, Row } from "@/components/ui/list"
import { LogoMark } from "@/components/ui/logo"
import { STEP_ROUBLE } from "@/core/money"
import { publicPage, SITE_DESCRIPTION, SITE_TITLE } from "@/lib/metadata"
import { paths } from "@/lib/paths"
import { getUser } from "@/server/auth/session"

export const metadata: Metadata = publicPage({
  title: { absolute: SITE_TITLE },
  description: SITE_DESCRIPTION,
  path: paths.home,
})

const STEPS = [
  {
    title: "Соберите группу",
    text: "Создайте её и отправьте друзьям ссылку-приглашение.",
  },
  {
    title: "Записывайте расходы",
    text: "Кто заплатил и между кем делить: поровну или с точной суммой для каждого.",
  },
  {
    title: "Рассчитайтесь",
    text: "Сервис сократит встречные долги и покажет, кто кому переводит и почему столько.",
  },
]

const TICKET = [
  { title: "Ужин", amount: 600_000 },
  { title: "Билеты", amount: 600_000 },
  { title: "Такси", amount: 150_000 },
]

/** Receipt of the trip on a dark tile. */
function Ticket() {
  return (
    <div className="group relative grid h-82.5 place-items-center overflow-hidden rounded-xl bg-dark md:h-105">
      <span
        aria-hidden
        className="rosette w-[94%] max-w-120 text-primary opacity-75 transition-transform duration-(--duration-modal) ease-out group-hover:scale-104 group-hover:-rotate-12"
      />
      <div className="relative w-53 rotate-8 bg-background p-5.5 text-sm shadow-ticket transition-transform duration-(--duration-modal) ease-out group-hover:-rotate-2 md:scale-117">
        <LogoMark className="mb-3 w-7.5" />
        <p className="display text-xl">Минск</p>
        <dl className="mt-3 border-t border-dashed border-input pt-2">
          {TICKET.map(({ title, amount }) => (
            <div key={title} className="flex justify-between gap-3 py-1">
              <dt>{title}</dt>
              <dd>
                <Money amount={amount} step={STEP_ROUBLE} />
              </dd>
            </div>
          ))}
          <div className="mt-2 flex justify-between gap-3 border-t border-dashed border-input pt-3 font-semibold">
            <dt>Всего</dt>
            <dd>
              <Money amount={1_350_000} step={STEP_ROUBLE} />
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}

export default async function HomePage() {
  if (await getUser()) redirect(paths.groups)
  return (
    <Page
      action={
        <ButtonLink href={paths.login} variant="soft" size="sm">
          Войти
        </ButtonLink>
      }
      width="none"
      className="gap-0 px-0 pt-0 md:px-0 md:pt-0 lg:px-0"
    >
      <div className="bg-primary">
        <div
          className={`${gutter} mx-auto grid max-w-site items-center gap-7 py-8.5 md:grid-cols-[1fr_0.95fr] md:gap-10 md:py-14`}
        >
          <div className="@container min-w-0">
            <h1 className="display text-[min(13.4cqi,3.875rem)] text-nowrap">
              Общие траты.
              <br />
              Ясный итог.
            </h1>
            <p className="my-5.5 max-w-md font-medium md:text-xl">
              Записывайте расходы вместе. В конце поездки увидите, кто кому сколько
              должен.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <ButtonLink
                href={paths.register}
                variant="dark"
                className="hover:[&_svg]:translate-x-[3px]"
              >
                Создать группу
                <ArrowRight aria-hidden />
              </ButtonLink>
              <TextLink href="#example" className="flex min-h-11 items-center text-sm">
                Посмотреть пример
              </TextLink>
            </div>
          </div>
          <Ticket />
        </div>
      </div>
      <div
        className={`${gutter} mx-auto grid w-full max-w-site gap-10 pt-10 md:grid-cols-2 md:gap-10 md:pt-14 lg:gap-16`}
      >
        <Section title="Как это работает">
          <ol className="mt-3 *:not-last:border-b">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4 py-4">
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold tabular-nums"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="mt-0.5 text-muted-foreground">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Section>
        <div id="example">
          <Section title="Пример: поездка в Минск">
            <Card tone="lavender" className="mt-4 md:p-7">
              <p>Трое друзей потратили 13 500 ₽ на ужин, билеты и такси.</p>
              <List className="*:border-foreground/15">
                <li>
                  <Row value={<Money amount={700_000} step={STEP_ROUBLE} />}>
                    По каждому расходу отдельно: 3 перевода
                  </Row>
                </li>
                <li>
                  <Row
                    className="*:font-semibold"
                    value={<Money amount={200_000} step={STEP_ROUBLE} />}
                  >
                    <b className="font-semibold">
                      После зачёта: 1&nbsp;перевод, Дима → Петя
                    </b>
                  </Row>
                </li>
              </List>
            </Card>
          </Section>
        </div>
      </div>
    </Page>
  )
}
