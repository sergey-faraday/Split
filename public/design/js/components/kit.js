/**
 * Pieces of markup shared by the examples of components, and the list of the examples.
 *
 * Icons are written as `{{name:size}}` and drawn when an example is shown.
 *
 * @module components/kit
 */
import { icon } from "../icons.js"

/** Components for the menu and the search. */
/** Markup, behaviour and rules of every component, by its address. */
export const items = [],
  examples = new Map()

/** Returns a function that adds a component to the group with this name. */
export const section =
  (group) =>
  (id, title, icon, description, usage, a11y, markup, setup, extra = "") => {
    const aliases = id.replaceAll("-", " ") + " " + extra
    items.push({ id, title, icon, description, group, aliases: aliases.trim() })
    examples.set(id, { markup, setup, usage, a11y })
  }

/** An icon inside the markup of an example. */
export const i = (name, size = 22) => `{{${name}:${size}}}`

/** Replaces the marks of icons with drawings. */
export const draw = (source) =>
  source.replace(/\{\{([\w-]+):(\d+)\}\}/g, (_, name, size) => icon(name, +size))

/** A surface with a border. */
export const card = (html, cls = "") =>
  `<div class="ds-card ds-stack ${cls}">${html}</div>`

/** A coloured stage around a small element. */
export const shot = (html) => `<div class="ds-shot ds-stack">${html}</div>`

/** A grey explanation. */
export const help = (text) => `<p class="ds-help">${text}</p>`

/** A line that announces the result to a screen reader. */
export const note = (text = "") => `<p class="ds-note" role="status">${text}</p>`

/** Heading inside an example. */
export const h = (title) => `<h3 class="ds-heading">${title}</h3>`

/** The main text of a row. */
export const title = (text) => `<span class="ds-title">${text}</span>`

/** Title with a caption, takes the free width of a row. */
export const grow = (main, sub = "") =>
  `<span class="ds-grow">${title(main)}${sub ? `<span class="ds-help">${sub}</span>` : ""}</span>`

/** A button. `kind` is the suffix of its class. */
export const btn = (text, kind = "", attrs = "") =>
  `<button type="button" class="ds-btn${kind ? " ds-btn-" + kind : ""}"${attrs ? " " + attrs : ""}>${text}</button>`

/** A button with an icon only. */
export const round = (icon, label, attrs = "", tone = "soft") =>
  btn(i(icon), tone + " ds-icon-btn", `aria-label="${label}" ${attrs}`)

/** Two icons in one place, one replaces the other. */
export const symbols = (first, second, size = 22) =>
  `<span class="ds-symbol" aria-hidden="true">${i(first, size)}${i(second, size)}</span>`

/** A tooltip with two texts, for the two states of a button. */
export const hint = (button, off, on) =>
  `<span class="ds-hint">${button}<span class="ds-tip" aria-hidden="true"><span>${off}</span><span>${on}</span></span></span>`

/** A link to another component. */
export const link = (text, id) =>
  `<a class="ds-link" href="#/components/${id}">${text} ${i("arrow-up-right", 17)}</a>`

/** A sum that never breaks between lines. */
export const money = (sum) => `<span class="ds-money">${sum} ₽</span>`

/** A status mark. */
export const tag = (msg, tone = "") =>
  `<span class="ds-tag${tone ? " ds-tone-" + tone : ""}">${msg}</span>`

/** A coloured circle. */
export const ava = (content, style = "") =>
  `<span class="ds-avatar ${style}" aria-hidden="true">${content}</span>`

/** A circle with an icon. */
export const iconAva = (name, tone = "lime") => ava(i(name), "ds-avatar-" + tone)

/** The three people of every example. */
export const people = ["Саша", "Петя", "Дима"]

/** A circle with the first letter of a name. */
export const face = (n) => ava(people[n][0], ["ds-avatar-rose", "", "ds-avatar-mint"][n])

/** Three circles in a stack. */
export const faces = `<span class="ds-faces" aria-label="Саша, Петя и Дима" role="img">${people.map((_, n) => face(n)).join("")}</span>`

/** A row of a list. */
export const item = (
  name,
  caption,
  before = "",
  after = "",
  element = "div",
  attrs = ""
) =>
  `<${element} class="ds-item" ${attrs}>${before}${grow(name, caption)}${after}</${element}>`

/** A list of rows. */
export const list = (rows) => `<div class="ds-list">${rows.join("")}</div>`

/** A block that opens and closes. */
export const details = (label, body, open = false) =>
  `<details class="ds-details"${open ? " open" : ""}><summary>${label}${i("chevron-down", 20)}</summary><p>${body}</p></details>`

/** Pairs of a name and a value. */
export const entries = (rows) =>
  `<dl class="ds-def">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`

/** A switch between a few options. */
export const segments = (name, labels, label) =>
  `<div class="ds-segments" role="radiogroup" aria-label="${label}">${labels.map((v, n) => `<label><input type="radio" name="${name}" value="${n}"${!n ? " checked" : ""}><span>${v}</span></label>`).join("")}</div>`

/** A field with its label. */
export const field = (id, label, input, hint = "") =>
  `<div class="ds-field"><label class="ds-label" for="${id}">${label}</label><div class="ds-input">${input}</div>${hint}</div>`

/** An explanation connected to a field. */
export const info = (id, text) => `<p id="${id}" class="ds-help">${text}</p>`

/** A place for the message about a mistake. */
export const error = (id) => `<p id="${id}" class="ds-error" role="alert" hidden></p>`

/** A button that looks like a link. */
export const action = (label, attrs = "") =>
  `<button type="button" class="ds-link" ${attrs}>${label}</button>`

/** A photo from the assets. */
export const picture = (file, alt) => `<img src="assets/${file}.webp" alt="${alt}">`

/** Dinner from the example trip. */
export const bill = item(
  "Ужин",
  "Еда · Плательщик Саша",
  iconAva("utensils", "rose"),
  money("6 000")
)

/** Tickets from the example trip. */
export const tickets = item(
  "Билеты",
  "Транспорт · Плательщик Петя",
  iconAva("ticket", "mint"),
  money("6 000")
)

/** The taxi from the example trip. */
export const taxi = item(
  "Такси",
  "Транспорт · Плательщик Дима",
  iconAva("car-front", "lime"),
  money("1 500")
)
