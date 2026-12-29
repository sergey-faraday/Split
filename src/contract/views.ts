/**
 * Output part of the contract: what pages and components receive from the data layer.
 *
 * Only plain serialisable data. Members are identified by join numbers, e-mails and user ids are
 * never included.
 *
 * @module contract/views
 */

import type { LedgerState } from "@/core/ledger"
import type { AmountStep } from "@/core/money"
import type { MemberNo } from "@/core/split"
import type { CategoryId } from "./categories"

/** A member as other members see them. */
export interface MemberView {
  no: MemberNo
  name: string
  isCreator: boolean
}

/** Who voided a record and when. */
interface VoidView {
  author: MemberNo
  at: string
}

/** One version of an expense. */
export interface ExpenseView {
  id: string
  title: string
  category: CategoryId
  amount: number
  payer: MemberNo
  splitMode: "equal" | "manual"
  shares: { member: MemberNo; amount: number }[]
  author: MemberNo
  /** ISO 8601, set by the server. */
  createdAt: string
  /** Previous version, if this record is a correction. */
  replacesId: string | null
  /** Next version, if this record has been corrected. */
  replacedById: string | null
  /** Set when the record no longer takes part in the calculation. */
  voided: VoidView | null
}

/** A transfer recorded by one of its sides. */
export interface TransferView {
  id: string
  from: MemberNo
  to: MemberNo
  amount: number
  author: MemberNo
  createdAt: string
  voided: VoidView | null
}

/** Everything a group page needs, read in one consistent snapshot. */
export interface GroupView {
  id: string
  name: string
  step: AmountStep
  /** Join number of the person who is looking. */
  me: MemberNo
  /** Whether that person created the group. */
  isCreator: boolean
  /** In join order. */
  members: MemberView[]
  /** Newest first, voided records included. */
  expenses: ExpenseView[]
  /** Newest first, voided records included. */
  transfers: TransferView[]
  /** Totals, balances and the settlement plan computed from active records. */
  state: LedgerState
}

/** A row of the "My groups" page. */
export interface GroupListItem {
  id: string
  name: string
  step: AmountStep
  /** How many people are in the group. */
  members: number
  /** Balance of the person who is looking. */
  balance: number
}

/** State of the invite link of a group, for its members. */
export type InviteView =
  | ({ status: "active"; url: string } & InviteFacts)
  | ({ status: "expired" | "used_up" } & InviteFacts)
  | { status: "group_full" }

/** Limits of an invite link and how much of them is used. */
interface InviteFacts {
  /** Id of the link, not its token: names the link that is being replaced. */
  id: string
  expiresAt: string
  joins: number
  maxJoins: number
}

/** What a person who is not a member may learn about an invite. */
export type InviteStatus = "valid" | "invalid" | "full"
