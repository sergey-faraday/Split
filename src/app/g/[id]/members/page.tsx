/**
 * `/g/[id]/members`: invite link and members of the group.
 *
 * @module app/g/members/page
 */
import { InviteCard } from "@/components/domain/access/invite-card"
import { Member, MemberAvatar } from "@/components/domain/shared/member"
import { GroupShell } from "@/components/layout/group-shell"
import { List, Row } from "@/components/ui/list"
import { MAX_MEMBERS } from "@/core/limits"
import { getGroupPage, groupMetadata } from "@/server/queries"

export const generateMetadata = ({ params }: PageProps<"/g/[id]/members">) =>
  groupMetadata(params, "Участники")

export default async function MembersPage({ params }: PageProps<"/g/[id]/members">) {
  const { group, user, invite } = await getGroupPage((await params).id)
  return (
    <GroupShell
      group={group}
      user={user}
      tab="members"
      title="Участники"
      note={`${group.name}\u00a0· ${group.members.length} из ${MAX_MEMBERS}`}
      width="wide"
    >
      <div className="grid items-start gap-7 md:grid-cols-2 md:gap-8">
        <InviteCard group={group} invite={invite} />
        <div>
          <List className="mt-0">
            {group.members.map((member) => (
              <li key={member.no}>
                <Row
                  icon={<MemberAvatar people={group} no={member.no} />}
                  note={member.isCreator ? "Создатель группы" : "Участник"}
                >
                  <span className="font-semibold">
                    <Member people={group} no={member.no} />
                  </span>
                </Row>
              </li>
            ))}
          </List>
          <p className="mt-3 text-sm text-muted-foreground">
            Убрать участника из группы нельзя: его расходы участвуют в общем расчёте.
          </p>
        </div>
      </div>
    </GroupShell>
  )
}
