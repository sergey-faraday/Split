/**
 * State of the prototype. It lives in memory until the page is reloaded.
 *
 * @module prototype/store
 */
import { demo, largeGroup } from "./data.js"

/** Everything that changes while the prototype is used. */
export const store = {
  firstWelcome: true,
  settledGroup: null,
  changedEntry: null,
  navStart: null,
}

/** Returns the example to its first state. */
export function reset() {
  store.settledGroup = store.changedEntry = store.navStart = null
  store.groups = [demo(), largeGroup()]
  store.g = store.groups[0]
  store.edit = null
  store.chosen = null
  store.mode = null
  store.authTab = "login"
  store.pendingInvite = false
  store.invitedName = "Аня"
  store.inviteState = "ready"
  store.notice = ""
  store.feedLimit = 10
  store.emptyState = "new"
}
reset()
