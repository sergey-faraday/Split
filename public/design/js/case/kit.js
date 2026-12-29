/**
 * Building blocks of the case study. Rows, headings, links and statements come from
 * `foundations/kit.js`: the case looks like the rest of the guide.
 *
 * @module case/kit
 */
import { icon } from "../icons.js"

/** Pages of the case for the menu and the search. */
export const items = []

/** Content of the pages, by address. */
export const views = new Map()

/** Adds a page: `view` returns its markup. */
export function chapter(id, title, icon, description, view) {
  items.push({ id, title, icon, description })
  views.set(id, view)
}

/** Large numbers with their meaning. */
export const facts = (rows) =>
  `<dl class="c-facts">${rows.map(([value, label]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`

/** Pictures side by side: file in `assets/case`, caption, text for a screen reader. */
export const shots = (rows, kind = "phone") =>
  `<div class="c-shots c-${kind}">${rows
    .map(
      ([file, caption, alt]) =>
        `<figure><img src="assets/case/${file}.webp" alt="${alt}" loading="lazy" width="${kind === "phone" ? 600 : 1600}" height="${kind === "phone" ? (file.startsWith("sketch") ? 1300 : 1200) : 1075}"><figcaption>${caption}</figcaption></figure>`
    )
    .join("")}</div>`

/** A table with a caption. The first cell of a row is its heading. */
export const table = (caption, head, rows) =>
  `<table class="c-table"><caption>${caption}</caption>
    <thead><tr>${head.map((cell) => `<th scope="col">${cell}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table>`

/** Compared options as cards, the chosen one first: what speaks for each and what against. */
export const options = (rows) =>
  `<ul class="c-options">${rows
    .map(
      ({ name, verdict, plus, minus }) =>
        `<li><small>${verdict}</small><h3>${name}</h3><p>${icon("plus", 20)}<span>${plus}</span></p><p>${icon("minus", 20)}<span>${minus}</span></p></li>`
    )
    .join("")}</ul>`

/** A paragraph of the story. */
export const text = (content) => `<p class="c-text">${content}</p>`

/** What the stage has given, in one block at the end of the page. */
export const result = (content) =>
  `<section class="c-result"><h2>Итог этапа</h2><p>${content}</p></section>`
