/**
 * Frame of all pages of a group: header with the navigation, title and the way back.
 *
 * @module components/layout/group-shell
 */

import type { ReactNode } from "react"
import { toneOf } from "@/components/domain/shared/member"
import type { GroupView } from "@/contract/views"
import { paths } from "@/lib/paths"
import { GroupNav, type GroupTab } from "./group-nav"
import { Page, PageTitle, type HeaderUser, type PageWidth } from "./page"

/**
 * Wraps the content of a group page. The group must already be loaded by `getGroupPage`.
 *
 * @param props.tab - Current section. Pages inside a section leave it out.
 * @param props.title - Title of the page. Without it the page is the overview of the group.
 * @param props.back - Where the arrow leads, the overview by default.
 */
export function GroupShell({
  group,
  user,
  tab,
  title,
  back = { href: paths.group(group.id), label: group.name },
  note,
  action,
  width,
  className,
  children,
}: {
  group: GroupView
  user: HeaderUser
  tab?: GroupTab
  title?: string
  back?: { href: string; label: string }
  note?: ReactNode
  action?: ReactNode
  width?: PageWidth
  className?: string
  children: ReactNode
}) {
  return (
    <Page
      user={{ name: user.name, mark: user.mark, tone: toneOf(group.me) }}
      nav={<GroupNav groupId={group.id} current={tab} />}
      width={width}
      className={className}
    >
      <PageTitle
        back={title ? back : undefined}
        note={note}
        action={action}
        large={!title}
      >
        {title ?? group.name}
      </PageTitle>
      {children}
    </Page>
  )
}
