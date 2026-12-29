"use server"
/**
 * Actions of the group list.
 *
 * @module server/actions/groups
 */

import { redirect } from "next/navigation"
import { createGroupSchema } from "@/contract/schemas"
import { GROUPS_PER_USER } from "@/core/limits"
import { paths } from "@/lib/paths"
import { limitCreation } from "@/server/auth/throttle"
import { createGroup as create } from "@/server/dal/groups"
import { userAction } from "./factory"

/** Creates a group and opens it. */
export const createGroup = userAction({
  schema: createGroupSchema,
  run: (user, input) =>
    create(user, input, (tx) => limitCreation(`group:${user.id}`, GROUPS_PER_USER, tx)),
  done: (groupId) => redirect(paths.group(groupId)),
})
