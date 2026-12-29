/**
 * `/g/[id]`: overview of a group: what the reader pays or receives, the total by categories, the
 * balances and the latest records. A group with one member shows the invite first.
 *
 * @module app/g/page
 */
import { ArrowUpRight, ChevronRight, Plus, Receipt, Users } from "lucide-react"
import { Balances, FORMULA, SHARE_MEANING } from "@/components/domain/balance/balances"
import { InviteCard } from "@/components/domain/access/invite-card"
import { BigMoney } from "@/components/domain/shared/money"
import { OperationList, operationsOf } from "@/components/domain/history/operations"
import { PersonalBlock } from "@/components/domain/balance/personal-block"
import { HowCalculated, Plan } from "@/components/domain/balance/plan"
import { Spending, type CategorySum } from "@/components/domain/expense/spending"
import { TransferButton } from "@/components/domain/transfer/transfer-button"
import { transferContext } from "@/components/domain/transfer/transfer-context"
import { TransferHost } from "@/components/domain/transfer/transfer-host"
import { GroupShell } from "@/components/layout/group-shell"
import { Section } from "@/components/layout/page"
import { ButtonLink } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty } from "@/components/ui/empty"
import { Link } from "@/components/ui/link"
import type { GroupView } from "@/contract/views"
import { paths } from "@/lib/paths"
import { FORMS, plural } from "@/lib/plural"
import { getGroupPage, groupMetadata } from "@/server/queries"

/** Records shown in the overview; the rest is one tap away. */
const LATEST = 4

export const generateMetadata = ({ params }: PageProps<"/g/[id]">) =>
  groupMetadata(params)

/** Total of the group with its categories. */
function Total({ group }: { group: GroupView }) {
  const { total, categories } = group.state
  return (
    <section className="min-w-0 md:rounded-xl md:bg-lavender-soft md:p-5 lg:px-7">
      <div className="flex items-start justify-between gap-2">
        <div className="@container min-w-0 flex-1">
          <h2 className="text-lg font-semibold md:text-[0.9375rem] md:font-medium">
            Общие расходы
          </h2>
          <p>
            <BigMoney
              amount={total}
              step={group.step}
              className="[--largest:2.375rem] lg:[--largest:2.875rem]"
            />
          </p>
        </div>
        <ButtonLink
          href={paths.categories(group.id)}
          variant="soft"
          size="icon"
          aria-label="Расходы по категориям"
          className="md:bg-background hover:[&_svg]:translate-x-0.5 hover:[&_svg]:-translate-y-0.5"
        >
          <ArrowUpRight aria-hidden />
        </ButtonLink>
      </div>
      <Spending
        groupId={group.id}
        step={group.step}
        total={total}
        categories={categories as CategorySum[]}
      />
    </section>
  )
}

export default async function OverviewPage({ params }: PageProps<"/g/[id]">) {
  const { group, user, invite } = await getGroupPage((await params).id)
  const operations = operationsOf(group)
  const alone = group.members.length === 1
  const add = (
    <>
      <Plus aria-hidden />
      Добавить расход
    </>
  )
  return (
    <GroupShell
      group={group}
      user={user}
      tab="summary"
      width="site"
      className="pb-0 md:gap-6 md:pt-10 md:pb-12"
      note={
        <Link
          href={paths.members(group.id)}
          className="group -my-2 inline-flex min-h-11 items-center gap-1.5 font-medium"
        >
          <Users aria-hidden className="size-4.5" />
          {plural(group.members.length, FORMS.member)}
          <ChevronRight
            aria-hidden
            className="size-4 transition-transform duration-(--duration-press) ease-out group-hover:translate-x-[3px]"
          />
        </Link>
      }
      action={
        operations.length > 0 && (
          <ButtonLink
            href={paths.newExpense(group.id)}
            className="hidden self-center md:inline-flex hover:[&_svg]:rotate-90"
          >
            {add}
          </ButtonLink>
        )
      }
    >
      <TransferHost context={transferContext(group)}>
        {alone && (
          <div className="w-full max-w-form">
            <InviteCard group={group} invite={invite} />
          </div>
        )}
        {operations.length === 0 ? (
          <Empty
            icon={Receipt}
            title="Расходов пока нет"
            action={
              <ButtonLink href={paths.newExpense(group.id)}>Добавить расход</ButtonLink>
            }
          >
            <p>Запишите первый: кто заплатил и между кем делить.</p>
          </Empty>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-x-4 md:gap-y-7 lg:gap-x-6">
              <div className="grid min-w-0 md:col-span-6 md:row-start-1">
                <PersonalBlock group={group} />
              </div>
              <div className="-mt-6 flex min-w-0 flex-col gap-2 md:col-span-12 md:row-start-2 md:-mt-5">
                {!alone && (
                  <p className="flex min-h-11 items-center px-1 text-sm">
                    <TransferButton look="link">Отметить другой перевод</TransferButton>
                  </p>
                )}
                <Plan group={group} />
              </div>
              <Section
                title="Балансы"
                link={{ href: paths.balances(group.id), label: "Все балансы" }}
                className="md:col-span-12 lg:col-span-8"
              >
                <p className="mt-1 text-sm text-muted-foreground max-md:hidden">
                  {FORMULA}. {SHARE_MEANING}.
                </p>
                <Balances group={group} />
                <div className="mt-3.5">
                  <HowCalculated group={group} />
                </div>
              </Section>
              <div className="md:col-span-6 md:col-start-7 md:row-start-1 md:grid">
                <Total group={group} />
              </div>
              <Section
                title="История"
                link={{
                  href: paths.expenses(group.id),
                  label: `Вся история: ${plural(operations.length, FORMS.operation)}`,
                }}
                className="md:col-span-12 lg:col-span-4"
              >
                <Card
                  tone="line"
                  className="mt-3 px-4 py-1.5 max-md:rounded-none max-md:border-0 max-md:p-0 md:rounded-xl"
                >
                  <OperationList
                    short
                    group={group}
                    operations={operations.slice(0, LATEST)}
                  />
                </Card>
              </Section>
            </div>
            <div className="sticky bottom-0 z-10 -mx-4 bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
              <ButtonLink href={paths.newExpense(group.id)} className="w-full">
                {add}
              </ButtonLink>
            </div>
          </>
        )}
      </TransferHost>
    </GroupShell>
  )
}
