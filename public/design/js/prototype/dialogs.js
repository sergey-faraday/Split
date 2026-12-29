/**
 * Dialogs of the prototype and the card of a record.
 *
 * @module prototype/dialogs
 */
import { categories } from "./data.js"
import { money } from "./format.js"
import { involved } from "./calculate.js"
import { store } from "./store.js"
import { $, $$, btn, dir, phrase, prettyDate, round, warn, who } from "./parts.js"

/** Opens a dialog or changes the open one. */
export function modal(title, body, source = "") {
  const d = $("dialog"),
    wasOpen = d.open
  const inspecting = Boolean(source)
  const focus = d.contains(document.activeElement)
    ? document.activeElement.dataset.step
    : null
  d.classList.toggle("pr-inspector", inspecting)
  const selected = source && store.view.querySelector('[data-pr="' + source + '"]')
  store.view
    .querySelectorAll(".pr-viewing")
    .forEach((el) => el.classList.remove("pr-viewing"))
  if (selected) selected.classList.add("pr-viewing")
  let pager = ""
  if (inspecting) {
    const kind = source.split(":")[0]
    const siblings = $$('[data-pr^="' + kind + ':"]').filter((b) => !d.contains(b))
    const n = siblings.indexOf(selected)
    if (n >= 0 && siblings.length > 1) {
      const arrow = (step, name, caption) =>
        round(
          siblings[n + step]?.dataset.pr || "none",
          name,
          caption,
          `data-step="${step}" ${siblings[n + step] ? "" : "disabled"}`
        )
      pager = `<div class="pr-pager"><span>${kind === "entry" ? "История" : kind === "detail" ? "Балансы" : "Категории"} · ${n + 1} из ${siblings.length}</span>
          ${arrow(-1, "chevron-left", "Назад по списку")}${arrow(1, "chevron-right", "Вперёд по списку")}</div>`
    }
  }
  d.innerHTML = `${pager}<div class="pr-pagehead"><h3 id="pr-title" aria-live="polite">${title}</h3>${round("close", "x", "Закрыть")}</div>${body}`
  if (!wasOpen) d.showModal()
  d.scrollTop = 0
  const target =
    d.querySelector("input") ||
    (focus && d.querySelector('[data-step="' + focus + '"]:enabled')) ||
    d.querySelector("[data-pr=close]")
  target.focus({ preventScroll: true })
}

/** Arrows change the record, a click outside closes the panel. */
export function wireDialog(d) {
  const owner = d.parentElement
  d.addEventListener("close", () => {
    if (!d.open)
      owner
        .querySelectorAll(".pr-viewing")
        .forEach((el) => el.classList.remove("pr-viewing"))
  })
  d.addEventListener("keydown", (e) => {
    if (
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.target.matches("input,textarea,select")
    )
      return
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const step = d.querySelector(
        '[data-step="' + (e.key === "ArrowLeft" ? -1 : 1) + '"]'
      )
      if (step) {
        e.preventDefault()
        step.click()
      }
    }
  })
  d.addEventListener("click", (e) => {
    if (e.target !== d || !d.classList.contains("pr-inspector")) return
    const r = d.getBoundingClientRect()
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      d.close()
  })
}

/** Tells whether the viewer may change the record. */
export function canChange(t) {
  return (
    t &&
    !t.void &&
    (store.g.me === 0 ||
      (t.isTransfer
        ? involved(t, store.g.me)
        : store.g.me === t.by || store.g.me === t.payer))
  )
}

/** The card of a record. */
export function showEntry(i) {
  const t = store.g.logs[i]
  const revised =
    t.replacement !== undefined
      ? btn("entry:" + t.replacement, "Открыть исправленную запись", "pr-soft pr-wide")
      : t.original !== undefined
        ? btn("entry:" + t.original, "Посмотреть до правки", "pr-soft pr-wide")
        : ""
  const title = t.isTransfer ? "Перевод" : phrase(t.title)
  const detail = t.isTransfer
    ? `<h3>${dir(t)}</h3>`
    : `<p>${categories[t.cat]} · Оплата ${who(t.payer)}</p>
      <b>${t.manual ? "Вручную" : "Поровну"}</b>${Object.entries(t.shares)
        .map(
          ([id, n]) =>
            `<div class="pr-pair">${who(id)} <strong>${money(n)}</strong></div>`
        )
        .join("")}`
  modal(
    title,
    `<div class="pr-form"><div class="pr-sum">${money(t.amount)}</div>
      ${detail}<p>${prettyDate(t)} · Автор записи ${who(t.by)}</p>${revised}
      ${
        canChange(t)
          ? (t.isTransfer ? "" : btn("edit:" + i, "Изменить", "pr-wide")) +
            btn(
              "undo:" + i,
              "Отменить " + (t.isTransfer ? "отметку" : "расход"),
              "pr-danger pr-wide"
            )
          : warn(
              t.void
                ? t.void + ". Эта запись исключена из расчёта."
                : t.isTransfer
                  ? "Отменить отметку могут стороны перевода или создатель группы."
                  : "Изменить или отменить расход могут автор записи, плательщик или создатель группы."
            )
      }
    </div>`,
    "entry:" + i
  )
}

/** Shows a message about a mistake and moves the focus there. */
export function showError(form, copy) {
  const message = form.querySelector(".pr-error")
  message.textContent = copy
  message.hidden = false
  message.focus()
}
