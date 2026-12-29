/**
 * Invite link of a group: state, address, limits and the way to replace it.
 *
 * @module components/domain/access/invite-card
 */

import { Card } from "@/components/ui/card"
import type { GroupView, InviteView } from "@/contract/views"
import { INVITE_MAX_JOINS, INVITE_TTL_DAYS } from "@/core/limits"
import { formatDate } from "@/lib/dates"
import { reissueInvite } from "@/server/actions/invites"
import { ConfirmButton } from "@/components/domain/shared/confirm-button"
import { CopyLink } from "./copy-link"
import { nameOf } from "@/components/domain/shared/member"

const HEADLINES = {
  active: "Ссылка действует",
  expired: "Ссылка не действует: срок истёк",
  used_up: "Ссылка не действует: вступления закончились",
}

/** Card with the link for every member; only the creator can replace the link. */
export function InviteCard({ group, invite }: { group: GroupView; invite: InviteView }) {
  if (invite.status === "group_full") {
    return (
      <Card>
        <h2 className="display text-2xl">Группа заполнена</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Вступить больше никто не может, поэтому ссылки нет.
        </p>
      </Card>
    )
  }
  const creator = group.members.find((member) => member.isCreator)!
  const active = invite.status === "active"
  return (
    <Card className="flex flex-col gap-3.5">
      <h2 className="display text-2xl">Ссылка-приглашение</h2>
      <p className="text-sm">
        <b className="font-semibold">{HEADLINES[invite.status]}.</b>{" "}
        {active
          ? "По ней вступит любой, у кого она есть. Название и участников группы человек увидит только после вступления."
          : "По ней больше никто не вступит."}
      </p>
      {active && <CopyLink key={invite.url} url={invite.url} />}
      <p className="text-sm">
        Срок действия: {active ? "до" : "истекал"} {formatDate(invite.expiresAt)}.
        Вступлений: {`${invite.joins}\u00a0из\u00a0${invite.maxJoins}`}.
      </p>
      {creator.no === group.me ? (
        <ConfirmButton
          label="Перевыпустить ссылку"
          title="Перевыпустить ссылку?"
          confirm="Перевыпустить"
          done="Новая ссылка готова"
          variant="white"
          size="sm"
          className="self-start"
          action={reissueInvite}
          input={{ groupId: group.id, previous: invite.id }}
        >
          <p>
            Старая ссылка перестанет работать. Тем, кто ещё не вступил, нужно будет
            отправить новую: она действует {INVITE_TTL_DAYS} дней, по ней смогут вступить{" "}
            {INVITE_MAX_JOINS} человек.
          </p>
        </ConfirmButton>
      ) : (
        <p className="text-sm text-muted-foreground">
          Перевыпустить ссылку может создатель группы: {nameOf(group, creator.no)}.
        </p>
      )}
    </Card>
  )
}
