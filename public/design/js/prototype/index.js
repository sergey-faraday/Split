/**
 * Mounts a screen of the prototype and wires its events.
 *
 * @module prototype
 */
import { $, $$, icon, page } from "./parts.js"
import { number, parse } from "./format.js"
import { calculate } from "./calculate.js"
import { store } from "./store.js"
import { balances, dashboard, header, history } from "./group.js"
import { auth, groupList, join, roster, splash, states } from "./entry.js"
import { categoryRows, wireChart } from "./chart.js"
import { expenseForm, readExpense, readTransfer, transferForm } from "./forms.js"
import { wireDialog } from "./dialogs.js"
import { change, onClick, onSubmit } from "./actions.js"

const renderers = {
  welcome: splash,
  auth,
  join,
  groups: groupList,
  group: dashboard,
  balances,
  expense: expenseForm,
  split: expenseForm,
  transfer: transferForm,
  history,
  categories: () => page("Категории", categoryRows()),
  members: roster,
  empty: states,
  desktop: dashboard,
}

/** Shows a screen of the prototype inside an element. */
export function mount(el, id = "group") {
  store.host = el
  store.screen = Object.hasOwn(renderers, id) ? id : "group"
  if (store.screen !== "expense") store.edit = null
  if (store.screen !== "history") store.feedLimit = 10
  if (store.screen !== "transfer") store.chosen = store.mode = null
  if (store.screen !== "auth" && store.screen !== "join") store.pendingInvite = false
  store.state = calculate(store.g)
  store.host.innerHTML = `<div class="pr-app">${header()}${store.notice ? `<div class="pr-status" role="status">${icon("check", 18)} ${store.notice}</div>` : ""}${renderers[store.screen]()}<dialog class="pr-dialog" aria-labelledby="pr-title"></dialog></div>`
  if (store.screen === "welcome") store.firstWelcome = false
  store.settledGroup = store.changedEntry = store.navStart = null
  store.notice = ""
  store.view = store.host.firstElementChild
  window.SochSelect?.init(store.view)
  wireDialog($("dialog"))
  $$(".pr-categories").forEach(wireChart)
  const balancesTable = $(".pr-table tbody")
  balancesTable?.addEventListener("click", (e) => {
    if (e.target.closest("button") || window.getSelection()?.toString()) return
    const name = e.target.closest("tr")?.querySelector("button")
    name?.focus({ preventScroll: true })
    name?.click()
  })
  store.view.addEventListener("click", onClick)
  store.view.addEventListener("submit", onSubmit)
  store.view.addEventListener("input", change)
  store.view.addEventListener("focusout", (e) => {
    const field = e.target
    if (field.inputMode === "decimal" && !field.readOnly) {
      const amount = parse(field.value)
      if (amount) field.value = number(amount)
    }
  })
  const form = $("form")
  if (form?.dataset.form === "expense") readExpense(form)
  if (form?.dataset.form === "transfer") readTransfer(form)
}

export { screens } from "./data.js"
export { reset } from "./store.js"
