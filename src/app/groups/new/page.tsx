/**
 * `/groups/new`: creates a group. The invite link appears together with the group.
 *
 * @module app/groups/new/page
 */
import type { Metadata } from "next"
import { GroupForm } from "@/components/domain/access/group-form"
import { Page, PageTitle } from "@/components/layout/page"
import { paths } from "@/lib/paths"
import { requireUser } from "@/server/queries"

export const metadata: Metadata = { title: "Новая группа" }

export default async function NewGroupPage() {
  const user = await requireUser()
  return (
    <Page user={user} width="form">
      <PageTitle back={{ href: paths.groups, label: "мои группы" }}>
        Новая группа
      </PageTitle>
      <GroupForm />
    </Page>
  )
}
