/**
 * Building blocks of the pages about the brand, the interface and the resources.
 *
 * `brand`, `style`, `text`, `kit` and `more` add a topic to their part of the menu.
 *
 * @module foundations/kit
 */
import { icon } from "../icons.js"
import { tokens as Tokens } from "../tokens.js"

const { safe } = window

/** Topics about the brand, the interface and the texts. */
/** Topics about the system itself. */
/** Topics with materials. */
/** Content, advice and the related topic, by address. */
export const items = [],
  about = [],
  resources = [],
  views = new Map()

const add = (list, group) => (id, title, ico, description, view, tip, related) => {
  list.push({ id, title, icon: ico, description, group })
  views.set(id, { view, tip, related })
}

/** Adds a topic about the brand. */
/** Adds a topic about the interface. */
/** Adds a topic about words. */
/** Adds a topic about the system. */
/** Adds a topic with materials. */
export const brand = add(items, "Бренд"),
  style = add(items, "Интерфейс"),
  text = add(items, "Редактура"),
  more = add(about, ""),
  kit = add(resources, "")

/** A link inside the guide. */
export const a = (url, label) =>
  `<a class="b-link" href="#/${url}">${label} ${icon("arrow-up-right", 18)}</a>`

/** A link that downloads a file. */
export const dl = (file, label) =>
  `<a class="b-link" href="${file}" download="${file.split("/").pop()}">${label}${icon("download", 18)}</a>`

/** A button that copies a piece of code. */
export const excerpt = (label, expr) =>
  `<button type="button" class="b-snippet" data-clip="${safe(expr)}"><span>${label}</span>${icon("copy", 16)}</button>`

/** A picture with its download link. */
export const asset = (name, caption, bg = "surface", kind = "") =>
  `<figure class="b-asset"><div class="b-img ${kind}" style="background:var(--${bg})"><img src="assets/${name}" alt="${caption}"></div><figcaption>${dl("assets/" + name, caption + " · " + name.split(".").pop().toUpperCase())}</figcaption></figure>`

/** Two blocks side by side. */
export const pair = (...children) => `<div class="b-pair">${children.join("")}</div>`

/** Heading of a part of the page. */
export const title = (t) => `<h2>${t}</h2>`

/** Rows of a term and its explanation. */
export const words = (rows) =>
  `<dl class="b-rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`

/** A coloured block with one large phrase. */
export const statement = (headline, shade = "lime") =>
  `<div class="b-statement" style="background:var(--${shade})"><span>${headline}</span></div>`

/** A button. `id` names its action. */
export const btn = (id, label, ico) =>
  `<button class="pill secondary" type="button" data-do="${id}">${ico ? icon(ico, 18) : ""}${label}</button>`

/** A list of options with a label. */
export const select = (id, label, choices) =>
  `<label class="b-label">${label}<select data-control="${id}">${choices.map(([k, v]) => `<option value="${k}"${["foreground", "background"].includes(id) ? ' data-color="' + groups[k] + '"' : ""}>${v}</option>`).join("")}</select></label>`

/** A range with its current value. */
export const slider = (id, label, min, max, value, step = 1) =>
  `<label class="b-label">${label} <output>${value}</output><input type="range" min="${min}" max="${max}" value="${value}" step="${step}" data-control="${id}"></label>`

/** Colours of the palette. */
export const groups = Tokens.color

/** Names of the colours, in the order of the palette. */
export const colorLabels = [
  "Баклажан",
  "Лайм",
  "Фон",
  "Подложка",
  "Пояснение",
  "Разделитель",
  "Успех",
  "Ошибка",
  "Фокус",
  "Сирень",
  "Жвачка",
  "Мандарин",
  "Мята",
  "Роза",
  "Лаванда",
]

/** Options for a list of colours. */
export const colorOpts = Object.keys(groups).map((k, i) => [k, colorLabels[i]])

/** Tokens of one group with a picture of the value. */
export const tokenRows = (category, mode) =>
  `<div class="b-scale">${Object.entries(Tokens[category])
    .map(
      ([k, v]) =>
        `<button data-clip="var(--${k})"><code>--${k}</code><span>${v}</span><i class="b-${mode}" style="--val:${v}"></i>${icon("copy", 16)}</button>`
    )
    .join("")}</div>`

/** Several links in a row. */
export const links = (...rows) =>
  `<div class="b-links">${rows.map(([url, t]) => a(url, t)).join("")}</div>`

/** Links to both files with tokens. */
export const copyPair = () =>
  `<div class="actions">${dl("css/tokens.css", "CSS-переменные")}${dl("tokens.json", "Токены JSON")}</div>`
