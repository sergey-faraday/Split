/**
 * Pieces of markup shared by the patterns, and the list of the patterns.
 *
 * `product` and `editorial` add a pattern to their group.
 *
 * @module patterns/kit
 */
import { icon } from "../icons.js"

const { tabMask } = window.Patterns

/** Patterns for the menu and the search. */
export const items = []

/** Markup and rules of every pattern, by its address. */
export const examples = new Map()

const register = (group) => (id, title, description, icon, demo, usage, check) => {
  items.push({ id, title, description, group, icon })
  examples.set(id, { demo, usage, check })
}

/** Adds a pattern of the application. */
export const product = register("Продукт")

/** Adds a pattern of a page with text. */
export const editorial = register("Редакционные блоки")

/** An icon of the size used in patterns. */
export const ico = (name, size = 22) => icon(name, size)

/** A photo from the assets. */
export const picture = (asset, alt = "") =>
  `<img class="pt-img" src="assets/${asset}.webp" alt="${alt}">`

/** A link that looks like a button. */
export const link = (label, route, style = "", name = "arrow-right") =>
  `<a class="pt-btn ${style}" href="#/${route}">${label}${name ? ico(name, 18) : ""}</a>`

/** A link to a screen of the prototype. */
export const go = (label, screen, style, name) =>
  link(label, "product/" + screen, style, name)

/** A button. `action` names what it does. */
export const button = (label, action, style = "", name = "") =>
  `<button type="button" class="pt-btn ${style}" data-pt="${action}">${label}${name ? ico(name, 18) : ""}</button>`

/** A button with an icon only. */
export const round = (label, action, name) =>
  `<button type="button" class="pt-btn pt-round" aria-label="${label}" data-pt="${action}">${ico(name, 20)}</button>`

/** Two icons, the tick replaces the sheets after copying. */
export const copyIcon = (size = 18) =>
  `<span class="pt-copy-icon" aria-hidden="true">${ico("copy", size)}${ico("check", size)}</span>`

/** An icon in a coloured square. */
export const badge = (name, style = "") =>
  `<span class="pt-badge ${style}" aria-hidden="true">${ico(name, 25)}</span>`

/** A small line above a heading. */
export const eyebrow = (label) => `<span class="pt-eyebrow">${label}</span>`

/** Heading of a pattern. */
export const h = (text, cls = "") => `<h3 class="pt-title ${cls}">${text}</h3>`

/** A paragraph larger than the text. */
export const lead = (text) => `<p class="pt-lead">${text}</p>`

/** Text next to a photo. */
export const imagePanel = (image, content, style = "") =>
  `<section class="pt-panel ${style}"><div class="pt-pad pt-stack">${content}</div>${picture(image)}</section>`

/** A narrow page on a coloured stage. */
export const device = (content, style = "") =>
  `<div class="pt-stage ${style}"><section class="pt-paper pt-stack">${content}</section></div>`

/** A row with an icon, text and a value. */
export const row = (name, title, detail, right = "") =>
  `<div class="pt-row">${badge(name)}<div><b>${title}</b><small>${detail}</small></div>${right}</div>`

/** Who pays whom. */
export const path = (from, to, sum) =>
  `<div class="pt-path"><span>${from} ${ico("arrow-right", 18)} ${to}</span><b>${sum}</b></div>`

/** The drawn arrow. */
export const twist =
  () => `<svg class="pt-twist" width="184" height="88" viewBox="0 0 184 88" aria-hidden="true" fill="none">
    <path d="M9 67C62 -20 99 14 71 51C41 91 31 30 121 37C149 40 158 64 144 71C120 84 119 29 172 11M151 11L174 9L174 32" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></svg>`

/** Questions and answers of the accordion. */
export const qa = [
  [
    "Почему Дима должен Пете?",
    "Дима заплатил за такси 1 500 ₽, а его доли за такси и ужин составили 3 500 ₽. Петя заплатил на 2 000 ₽ больше своей доли. Одного перевода Пете хватит, чтобы закрыть оба баланса.",
  ],
  [
    "Как поделить чек, если все заказали разное?",
    "При добавлении расхода выберите «Вручную» и введите долю каждого. Под полями видно, сколько ещё нужно распределить.",
  ],
  [
    "Кому достанется лишняя копейка?",
    "Начинаем с того, кто заплатил, если он участвует в делении. Затем прибавляем по копейке в порядке вступления в группу.",
  ],
  [
    "Где отметить возврат?",
    "Переведите деньги привычным способом. Затем откройте группу и отметьте перевод. Это может сделать любой из двух участников перевода.",
  ],
]

/** A list of questions, the first one is open. */
export const accordion = (rows) =>
  `<div class="pt-faq">${rows.map(([q, a], i) => `<details ${i ? "" : "open"}><summary>${q}${ico("plus", 22)}</summary><p>${a}</p></details>`).join("")}</div>`

/** Debts before and after they are settled together. */
export const compare = [
  [
    "До зачёта",
    () =>
      path("Дима", "Саша", "3 000 ₽") +
      path("Саша", "Петя", "3 000 ₽") +
      path("Петя", "Дима", "1 000 ₽") +
      "<p>Три перевода на 7 000 ₽.</p>",
  ],
  [
    "После зачёта",
    () =>
      path("Дима", "Петя", "2 000 ₽") +
      "<p>Саша в расчёте. Достаточно одного перевода на 2 000 ₽.</p>",
  ],
]

/** Tabs with a moving highlight. */
export const tabs = (label, data, initial = 0) => `<div class="pt-tabs">
    <div class="pt-tabrow" role="tablist" aria-label="${label}" style="--pt-count:${data.length}">
      ${data.map(([title], i) => `<button type="button" role="tab" aria-selected="${i === initial}" tabindex="${i === initial ? "0" : "-1"}">${title}</button>`).join("")}
      <span class="pt-tab-mask" aria-hidden="true" inert style="clip-path:${tabMask(initial, data.length)}">${data.map(([title]) => `<span>${title}</span>`).join("")}</span>
    </div>
    ${data.map(([title, panel], i) => `<div role="tabpanel" aria-label="${title}" tabindex="0" ${i === initial ? "" : "hidden"}>${panel()}</div>`).join("")}
  </div>`
