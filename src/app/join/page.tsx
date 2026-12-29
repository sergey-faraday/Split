/**
 * `/join#<token>`: page of an invite link. The token arrives in the fragment, moves into a cookie
 * and disappears from the address. Until the person joins, the page says nothing about the group.
 *
 * `?invite=` is the invite that this tab shows. The cookie is common to all tabs, so after a
 * reload, a sign-out or a sign-in the two are compared.
 *
 * @module app/join/page
 */
import { Link2Off, Lock, UserPlus, Users, type LucideIcon } from "lucide-react"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { ActionButton } from "@/components/domain/shared/action-button"
import { InviteToken } from "@/components/domain/access/invite-token"
import { Page } from "@/components/layout/page"
import { ButtonLink } from "@/components/ui/button"
import { Empty } from "@/components/ui/empty"
import { publicPage } from "@/lib/metadata"
import { paths } from "@/lib/paths"
import { logout } from "@/server/actions/auth"
import { dismissInvite, join } from "@/server/actions/invites"
import type { CurrentUser } from "@/server/auth/session"
import { getJoinPage, type JoinPage as JoinPageData } from "@/server/queries"

export const metadata: Metadata = {
  ...publicPage({
    title: "Приглашение в группу",
    preview: "Вас пригласили в группу",
    picture: "invite",
    description:
      "Общие расходы: кто за что платил и кто кому сколько должен. Откройте ссылку, чтобы вступить.",
    path: paths.join,
  }),
  referrer: "no-referrer",
  robots: { index: false },
}

/** Text of one state with its actions. */
function State({
  icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon
  title: string
  text: string
  children?: ReactNode
}) {
  return (
    <Empty icon={icon} heading="h1" title={title} action={children}>
      <p>{text}</p>
    </Empty>
  )
}

/** A member has nothing to decide: the link only shows the way. */
const Joined = ({ groupId }: { groupId: string }) => (
  <State icon={Users} title="Вы уже в этой группе" text="Вступать ещё раз не нужно.">
    <ButtonLink href={paths.group(groupId)}>Открыть группу</ButtonLink>
  </State>
)

const toGroups = <ButtonLink href={paths.groups}>К моим группам</ButtonLink>

const Invalid = () => (
  <State
    icon={Lock}
    title="Ссылка больше не действует"
    text="Попросите у создателя группы новую ссылку-приглашение."
  >
    {toGroups}
  </State>
)

/**
 * The browser does not keep the invite of this tab any more: another tab has joined or opened a
 * later one, or a day has passed.
 */
const Changed = () => (
  <State
    icon={Link2Off}
    title="Откройте приглашение ещё раз"
    text="Возможно, вы уже вступили в другой вкладке: проверьте «Мои группы». Если нет, нажмите на нужную ссылку в сообщении: так вы вступите именно в ту группу, куда вас позвали."
  >
    {toGroups}
  </State>
)

/** A working link: an invitation to sign in, or the "join" button. */
function Valid({ user, invite }: { user: CurrentUser | null; invite: string }) {
  if (!user) {
    const back = encodeURIComponent(paths.joinInvite(invite))
    return (
      <State
        icon={UserPlus}
        title="Вас пригласили в группу совместных расходов"
        text="Название и участники появятся после вступления. Данные группы видят только её участники. В какую группу вас зовут, знает тот, кто прислал ссылку."
      >
        <ButtonLink href={`${paths.register}?next=${back}`}>
          Зарегистрироваться
        </ButtonLink>
        <ButtonLink href={`${paths.login}?next=${back}`} variant="soft">
          Войти
        </ButtonLink>
      </State>
    )
  }
  return (
    <State
      icon={UserPlus}
      title="Приглашение действует"
      text="Название и участники появятся после вступления. Выйти из группы потом нельзя."
    >
      <ActionButton action={join} input={{ invite }}>
        Вступить в группу
      </ActionButton>
      <ActionButton action={dismissInvite} input={{ invite }} variant="soft">
        Не сейчас
      </ActionButton>
      <p className="mt-2 text-sm">
        Вы вошли как {user.name}.{" "}
        <ActionButton action={logout} input={{ invite }} look="link">
          Не вы?
        </ActionButton>
      </p>
    </State>
  )
}

/** What the visitor sees for the invite that the server knows about. */
function Invite({ user, status, invite, memberOf }: JoinPageData) {
  if (memberOf) return <Joined groupId={memberOf} />
  if (status === "valid" && invite) return <Valid user={user} invite={invite} />
  if (status !== "full") return <Invalid />
  return (
    <State
      icon={Users}
      title="Группа заполнена"
      text="Вступить нельзя. Напишите тому, кто прислал ссылку."
    >
      {toGroups}
    </State>
  )
}

export default async function JoinPage({ searchParams }: PageProps<"/join">) {
  const { invite: expected } = await searchParams
  const data = await getJoinPage()
  const changed =
    expected && paths.joinInvite(String(expected)) !== paths.joinInvite(data.invite)
  return (
    <Page user={data.user ?? undefined} width="form">
      <InviteToken invite={data.invite}>
        {changed ? <Changed /> : <Invite {...data} />}
      </InviteToken>
      <noscript>
        <p>Чтобы открыть приглашение, включите JavaScript.</p>
      </noscript>
    </Page>
  )
}
