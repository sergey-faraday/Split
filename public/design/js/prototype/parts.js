/**
 * Buttons, avatars, rows and other small pieces of the prototype.
 *
 * @module prototype/parts
 */
import { icon as glyph } from "../icons.js"
import { esc, number } from "./format.js"
import { store } from "./store.js"

/** An icon of the size used in the prototype. */
export const icon = (n, s = 20) => glyph(n, s)

/** Finds one element of the prototype. */
export const $ = (q) => store.view.querySelector(q)

/** Finds all matching elements of the prototype. */
export const $$ = (q) => Array.from(store.view.querySelectorAll(q))

/** Name of a member. */
export const who = (i) => esc(store.g.names[i])

// Group only the displayed text. Inputs, accessible names and stored values stay plain.
/** A name that moves to the next line as a whole. */
export const phrase = (text) => `<span class="ds-phrase">${esc(text)}</span>`
const badge = (t) => `<span class="pr-tag">${t}</span>`

/** Name of a member with a mark for the viewer. */
export const member = (i) =>
  phrase(store.g.names[i]) + (i === store.g.me ? " " + badge("Вы") : "")

/** Avatar of a member. */
export const av = (i) =>
  `<span class="pr-avatar pr-c${i % 6}" aria-hidden="true">${esc(store.g.names[i].slice(0, 1).toUpperCase())}</span>`

/** A coloured circle with an icon. */
export const disc = (sym, c = 0, s = 21, expand = false) =>
  `<span class="pr-disc pr-c${c}" aria-hidden="true">${icon(sym, s)}${expand ? icon("arrow-up-right", s) : ""}</span>`

/** A button. `act` names what happens in `actions.js`. */
export const btn = (act, text, kind = "", attr = "") =>
  `<button type="button" class="pr-button ${kind}" data-pr="${act}" ${attr}>${text}</button>`

/** A button with an icon only. */
export const round = (act, sym, name, attr = "") =>
  btn(act, icon(sym, 21), "pr-round", `aria-label="${name}" title="${name}" ${attr}`)

/** A button that looks like a link. */
export const action = (act, txt) => btn(act, txt, "pr-text")

/** The main button of a form. */
export const submit = (txt) =>
  `<button class="pr-button pr-wide" type="submit">${txt}</button>`

/** Options of a select. */
export const options = (arr, sel, icons) =>
  arr
    .map(
      (value, i) =>
        `<option value="${i}"${icons ? ' data-icon="' + icons[i] + '"' : ""} ${sel === i ? "selected" : ""}>${esc(value)}</option>`
    )
    .join("")

/** A place for the message about a mistake. */
export const error = '<p role="alert" tabindex="-1" class="pr-error" hidden></p>'

/** A page with a heading and the way back. */
export const page = (title, body, back = "group") =>
  `<section class="pr-page"><div class="pr-pagehead">${round("go:" + back, "arrow-left", "Назад")}<h2>${title}</h2></div>${body}</section>`

/** Heading of a block with a link to the full page. */
export const line = (title, to, suffix = "") =>
  `<div class="pr-line"><h3>${title}</h3>${to ? round("go:" + to, "arrow-right", "Открыть раздел «" + title + "»") : suffix}</div>`

/** Who pays whom, readable aloud. */
export const dir = (t) =>
  `<span class="pr-direction"><span class="pr-sr">От кого </span>${who(t.from)} <span aria-hidden="true">→</span><span class="pr-sr"> кому </span> ${who(t.to)}</span>`

/** A note with an icon. */
export const warn = (t) =>
  `<div class="pr-note">${icon("info", 20)}<span>${t}</span></div>`

/** Address of a screen. */
export const route = (id) => "#/product/" + id

/** The rosette. */
export const flower = () =>
  `<svg class="pr-flower" viewBox="0 0 240 240" fill="none" aria-hidden="true">${Array.from({ length: 24 }, (_, i) => `<ellipse cx="120" cy="120" rx="49" ry="112" stroke="currentColor" stroke-width="2.2" transform="rotate(${i * 7.5} 120 120)"/>`).join("")}</svg>`

/** Date of a record. */
export const prettyDate = (op) =>
  op.date
    ? '<time datetime="' + op.date + '">Сегодня</time>'
    : '<time datetime="06-14">14 июня</time>'

/** An empty state. */
export function blank(sym, title, copy, controls = "") {
  return `<div class="pr-blank${sym === "loader-circle" ? " pr-loading" : ""}">${disc(sym, 1, 30)}<h3>${title}</h3><p>${copy}</p>${controls}</div>`
}

/** The field for a sum. */
export const fieldSum = (n, readonly = false) =>
  `<label class="pr-field">Сумма в рублях<span class="pr-inputline pr-value"><input type="text" inputmode="decimal" autocomplete="off" name="amount" aria-describedby="pr-amount-hint" value="${n ? number(n) : ""}" ${readonly ? "readonly" : ""} placeholder="0" maxlength="20" required><span aria-hidden="true">₽</span></span><small id="pr-amount-hint">${readonly ? "Сумма из рекомендации. Для изменения выберите «Своя сумма»." : "До 10 000 000 ₽, не больше двух знаков после запятой."}</small></label>`
