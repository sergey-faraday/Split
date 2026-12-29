/**
 * `/groups`: groups of the signed-in person with their own balance in each one.
 *
 * @module app/groups/page
 */
import { ChevronRight, Plane, Plus, Users } from "lucide-react"
import type { Metadata } from "next"
import { ActionButton } from "@/components/domain/shared/action-button"
import { Balance } from "@/components/domain/shared/money"
import { Page, PageTitle } from "@/components/layout/page"
import { ButtonLink } from "@/components/ui/button"
import { Disc, DISC_TONES } from "@/components/ui/disc"
import { Empty } from "@/components/ui/empty"
import { Link } from "@/components/ui/link"
import type { GroupListItem } from "@/contract/views"
import { paths } from "@/lib/paths"
import { FORMS, plural } from "@/lib/plural"
import { logout } from "@/server/actions/auth"
import { getGroupsPage } from "@/server/queries"

export const metadata: Metadata = { title: "Мои группы" }

/** A row on a phone, a card from 768 px. */
function GroupLink({ group, index }: { group: GroupListItem; index: number }) {
  return (
    <Link
      href={paths.group(group.id)}
      className="group flex min-h-13 pressable items-center gap-3 py-3 md:grid md:min-h-50 md:grid-cols-[1fr_auto] md:rounded-xl md:border md:p-5.5 md:hover:-translate-y-[3px] md:hover:bg-muted"
    >
      <Disc tone={DISC_TONES[index % DISC_TONES.length]} className="md:self-start">
        <Plane />
      </Disc>
      <span className="min-w-0 flex-1 self-end wrap-anywhere max-md:self-center md:col-start-1 md:row-start-2">
        <span className="font-semibold md:text-lg">{group.name}</span>
        <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">
          {plural(group.members, FORMS.member)}
        </span>
      </span>
      <span className="shrink-0 text-right md:col-start-2 md:row-start-2 md:self-end">
        <Balance amount={group.balance} step={group.step} />
      </span>
      <ChevronRight
        aria-hidden
        className="size-4.5 shrink-0 transition-transform duration-(--duration-press) ease-out group-hover:translate-x-[3px] md:col-start-2 md:row-start-1 md:mt-3 md:self-start md:justify-self-end"
      />
    </Link>
  )
}

export default async function GroupsPage() {
  const { user, groups } = await getGroupsPage()
  return (
    <Page
      width="wide"
      user={user}
      action={
        <ActionButton action={logout} look="link" className="min-h-11 text-sm">
          Выйти
        </ActionButton>
      }
    >
      <PageTitle
        action={
          groups.length > 0 && (
            <ButtonLink href={paths.newGroup} size="sm">
              <Plus aria-hidden />
              Создать
            </ButtonLink>
          )
        }
      >
        Мои группы
      </PageTitle>
      {groups.length === 0 ? (
        <Empty
          icon={Users}
          title="Групп пока нет"
          action={<ButtonLink href={paths.newGroup}>Создать группу</ButtonLink>}
        >
          <p>Создайте первую или откройте ссылку, которой с вами поделились друзья.</p>
        </Empty>
      ) : (
        <ul className="max-md:*:not-last:border-b md:grid md:grid-cols-2 md:gap-4">
          {groups.map((group, index) => (
            <li key={group.id}>
              <GroupLink group={group} index={index} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}
