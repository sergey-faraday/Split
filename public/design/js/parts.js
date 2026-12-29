/**
 * Small pieces of markup and the fixed elements of the page that several modules use.
 *
 * @module parts
 */
import { icon } from "./icons.js"

const { safe } = window

/** Finds one element of the page. */
export const $ = (q) => document.querySelector(q)

/** Fixed elements of the page: the content, the header and the dialogs. */
export const main = $("#main"),
  top = $("#topbar"),
  finder = $("#finder"),
  drawer = $("#drawer"),
  light = $("#artview")

/** Escapes a description and keeps short names in quotes on one line. */
export const description = (text) =>
  safe(text).replace(/«[^«»\n]+»[.,!?…]?/gu, '<span class="ds-phrase">$&</span>')

/** A link to an address of the guide. */
export const path = (url, text, cls = "", current = false) =>
  `<a href="#/${url}" class="${cls}"${current ? ' aria-current="page"' : ""}>${text}</a>`

/** A round button with an icon. `id` names its action in `app.js`. */
export const control = (name, label, id, extra = "") =>
  `<button class="round ${extra}" aria-label="${label}" title="${label}" data-nav="${id}">${icon(name, 21)}</button>`

/** The sign without the name. */
export const mark = `<img class="mark" src="assets/sochtemsya-mark.svg" alt="">`

/** The logo, dark or for a dark background. */
export const logo = (inverse = false) =>
  `<img class="logotype" src="assets/sochtemsya${inverse ? "-inverse" : ""}.svg" alt="Сочтёмся">`

/** A picture that fills its frame. */
export const image = (name, ext = "webp") =>
  `<img class="art-image" src="assets/${name}.${ext}" alt="">`

/** The bottom of the public pages. */
export function footer() {
  return `<footer class="foot">${path("", logo())}<nav><a href="/">Сервис</a>${path("case", "Кейс")}${path("about/get-started", "О системе")}${path("product/group", "Демо")}${path("resources/downloads", "Материалы")}</nav>${control("arrow-up", "Наверх", "up")}</footer>`
}
