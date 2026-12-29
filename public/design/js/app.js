/**
 * The guide itself: routes in the hash, navigation, search and the stage of the prototype.
 *
 * Every address is `#/section/topic`. The content of the sections lives in the folders next to
 * this file, `catalog.js` puts them together.
 *
 * @module app
 */
import {
  $,
  control,
  description,
  drawer,
  finder,
  image,
  light,
  logo,
  main,
  path,
  top,
} from "./parts.js"
import { data, index, keys } from "./catalog.js"
import { direction, gallery, showArt, work } from "./gallery.js"
import { icon } from "./icons.js"
import { mount as mountCase, overview } from "./case/index.js"
import { mount as mountTopic } from "./foundations/index.js"
import { mount as mountComponent } from "./components/index.js"
import { mount as mountPattern } from "./patterns/index.js"
import { mount as mountPrototype, reset as resetPrototype } from "./prototype/index.js"

const { copyText, feedback } = window

let sect,
  id,
  curr,
  lastSide = "",
  sideY = 0,
  previewWidth = "auto"

function header() {
  const doc = (!!data[sect] && sect !== "case") || sect === "docs"
  return `<div class="bar">${path("", logo(), "home-link")}<nav aria-label="Основная навигация" class="switcher">${path("", icon("globe", 18) + "<span>Вдохновение</span>", "", !sect)}${path("direction", icon("compass", 18) + "<span>Гайд</span>", "", sect === "direction")}${path("case", icon("milestone", 18) + "<span>Кейс</span>", "", sect === "case")}</nav>
      <div class="bar-actions">${path("product/group", "Демо" + icon("arrow-up-right", 16), "pill demo-shortcut")}${control("search", "Поиск  ⌘ K", "find", "find-btn")}${path("docs", icon("book-open", 19) + "<span>Документация</span>", "pill nav-docs", doc)}
      ${control("menu", "Открыть меню", "menu", "small-menu")}</div></div>`
}

function grouped(items) {
  const groups = new Map()
  for (const i of items) {
    const g = i.group || ""
    if (!groups.has(g)) groups.set(g, [])
    groups.get(g).push(i)
  }
  return [...groups]
}

function side() {
  return `<nav class="side" aria-label="Библиотека">
      <button class="side-search" data-nav="find">${icon("search", 19)} Поиск <kbd>⌘ K</kbd></button>
      ${path("docs", icon("layout-grid", 19) + "Обзор", "side-head", sect === "docs")}
      ${keys
        .map((k) => {
          const [title, ico, , list] = data[k]
          return (
            path(
              k,
              icon(ico, 19) + title + `<small>${list.length}</small>`,
              "side-head",
              k === sect
            ) +
            (k === sect
              ? `<div class="side-sub">${grouped(list)
                  .map(
                    ([g, arr]) =>
                      (g ? `<div class="side-group">${g}</div>` : "") +
                      arr
                        .map((i) => path(k + "/" + i.id, i.title, "", i.id === id))
                        .join("")
                  )
                  .join("")}</div>`
              : "")
          )
        })
        .join("")}</nav>`
}

function docHome() {
  return `<div class="doc-cover"><div><h1>Дизайн-система</h1><p>Как «Сочтёмся» помогает друзьям вести общие расходы.</p>
      <div class="actions">${path("product/group", "Попробовать демо" + icon("arrow-up-right", 18), "pill primary")}${path("foundations/motion-system", icon("orbit", 19) + "Анимация UI", "pill secondary")}</div></div>${image("sticker", "svg")}</div>
      <div class="doc-grid">${keys
        .map((k) => {
          const [title, ico, desc, list] = data[k]
          return path(
            k,
            `<div>${icon(ico, 28)}<small>${list.length}</small></div><h2>${title}</h2><p>${desc}</p>`,
            "doc-tile"
          )
        })
        .join(
          ""
        )}</div>${path("resources/downloads", icon("download", 21) + "Материалы и токены" + icon("arrow-right", 19), "get-files")}`
}

function catalog() {
  const list = data[sect][3]
  return `<div class="catalog">${grouped(list)
    .map(
      ([g, items]) => `<section>${g ? `<h2>${g}</h2>` : ""}<div class="catalog-grid">
      ${items.map((i) => path(sect + "/" + i.id, icon(i.icon || "shapes", 22) + `<span>${i.title}</span>` + icon("arrow-up-right", 18), "cat-item")).join("")}
    </div></section>`
    )
    .join("")}</div>`
}

function docPage() {
  if (sect === "docs") return docHome()
  const [title, , , list] = data[sect]
  const pos = curr ? list.findIndex((x) => x.id === id) : -1
  const neighbor = (delta) => {
    const n = list[pos + delta]
    return n
      ? path(
          sect + "/" + n.id,
          icon(delta === 1 ? "arrow-right" : "arrow-left", 19) + n.title
        )
      : "<span></span>"
  }
  return `<div class="doc-heading"><div class="crumbs">${path("docs", "Обзор")}${curr ? icon("chevron-right", 15) + path(sect, title) : ""}${control("link-2", "Скопировать ссылку", "link")}</div>
     <h1>${curr ? curr.title : title}</h1><p>${description(curr ? curr.description : data[sect][2])}</p></div>
     ${!curr ? (sect === "case" ? overview() : catalog()) : '<div id="sample"></div>'}
     ${curr ? `<nav class="neighbor" aria-label="Соседние страницы">${neighbor(-1)}${neighbor(1)}</nav>` : ""}`
}
let expanded = false

function demo() {
  const box = $("#sample")
  box.innerHTML = `<div class="demo-controls"><div class="demo-modes" role="group" aria-label="Ширина экрана">${[
    ["auto", "expand", "Авто"],
    ["phone", "smartphone", "Телефон"],
    ["wide", "monitor", "Компьютер"],
  ]
    .map(
      ([key, ico, label]) =>
        `<button type="button" title="${label}" aria-label="${label}" data-width="${key}">${icon(ico, 18)}<span>${label}</span></button>`
    )
    .join("")}</div>
      <span class="demo-tools">${control("rotate-ccw", "Сбросить демо", "reset")}${control("maximize-2", "Развернуть демо", "expandDemo")}</span></div>
      <div class="demo-space"><div id="demo"></div></div>
      <p class="caption">Демо на вымышленных данных. Сервис учитывает уже сделанные переводы. Деньги остаются на ваших счетах.</p>`
  resizeDemo(previewWidth)
  setStage(expanded)
  mountPrototype($("#demo"), id)
}

function resizeDemo(key) {
  previewWidth = key
  document
    .querySelectorAll("[data-width]")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.width === key)))
  $(".demo-space").dataset.view = key === "auto" ? "fluid" : key
}

function setStage(on) {
  expanded = on
  document.documentElement.classList.toggle("stage", on)
  const b = $("[data-nav=expandDemo]")
  if (b) {
    b.title = on ? "Свернуть демо (Esc)" : "Развернуть демо"
    b.setAttribute("aria-label", b.title)
    b.innerHTML = icon(on ? "minimize-2" : "maximize-2", 20)
  }
}

function toggleStage() {
  setStage(!expanded)
  window.scrollTo(0, 0)
  $("[data-nav=expandDemo]").focus({ preventScroll: true })
}

// One highlight follows the pointer along the rail, including wrapped labels.
function railMotion(rail) {
  const list = rail.querySelector(".side-sub")
  if (!list || !window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return
  const mark = document.createElement("i")
  mark.setAttribute("aria-hidden", "true")
  list.appendChild(mark)
  function reset() {
    mark.classList.remove("visible")
  }
  list.addEventListener("pointerover", (e) => {
    const link = e.target.closest("a:not([aria-current])")
    if (!link || SochMotion.keyboard || SochMotion.reduced || e.pointerType !== "mouse")
      return reset()
    mark.classList.toggle("tracking", mark.classList.contains("visible"))
    mark.style.height = link.offsetHeight + "px"
    mark.style.transform = "translateY(" + link.offsetTop + "px)"
    mark.classList.add("visible")
  })
  list.addEventListener("pointerleave", reset)
  list.addEventListener("keydown", reset)
}

function render(initial = false) {
  if ($(".rail")) {
    lastSide = sect
    sideY = $(".rail").scrollTop
  }
  document.querySelectorAll("dialog[open]").forEach((d) => d.close())
  const route = location.hash.replace(/^#\/?/, "").split("/")
  sect = route[0]
  id = route[1]
  if (sect === "brand") sect = "direction"
  if (sect === "images") sect = ""
  if (!["", "direction", "docs", ...keys].includes(sect)) sect = "404"
  curr = index.find((x) => x.section === sect && x.id === id)
  if (id && !curr) sect = "404"
  if (sect !== "product" || !curr) setStage(false)
  top.innerHTML = header()
  document.title =
    (curr?.title ||
      data[sect]?.[0] ||
      { docs: "Документация", direction: "Гайд", 404: "Страница не найдена" }[sect] ||
      "Дизайн-система") + " · Сочтёмся"
  if (!sect) main.innerHTML = gallery()
  else if (sect === "direction") main.innerHTML = direction()
  else if (sect === "404")
    main.innerHTML = `<section class="missing"><h1>Такой страницы нет</h1>${path("docs", "Открыть документацию", "pill primary")}</section>`
  else {
    main.innerHTML = `<div class="docs-frame"><aside class="rail">${side()}</aside><article class="article">${docPage()}</article></div>`
    if (curr) {
      if (sect === "product") demo()
      else if (sect === "components") mountComponent($("#sample"), id)
      else if (sect === "patterns") mountPattern($("#sample"), id)
      else if (sect === "case") mountCase($("#sample"), id)
      else mountTopic($("#sample"), id)
    }
    const rail = $(".rail"),
      active =
        rail.querySelector(".side-sub [aria-current]") ||
        rail.querySelector(".side-head[aria-current]")
    railMotion(rail)
    if (lastSide === sect) rail.scrollTop = sideY
    if (
      active &&
      (active.offsetTop < rail.scrollTop ||
        active.offsetTop + 48 > rail.scrollTop + rail.clientHeight)
    )
      rail.scrollTop = active.offsetTop - rail.clientHeight * 0.36
  }
  if (!initial) main.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}
const norm = (s) =>
  s
    .toLowerCase()
    .replaceAll("ё", "е")
    .replace(/[-\s]+/gu, " ")

function find() {
  drawer.close()
  finder.innerHTML = `<div class="find-input">${icon("search", 22)}<input type="search" placeholder="Что ищем?" aria-label="Поиск" autofocus>${control("x", "Закрыть", "close")}</div><div class="matches"></div>`
  const input = finder.querySelector("input"),
    results = $(".matches")
  function fill() {
    const term = norm(input.value.trim()),
      words = term.split(/\s+/)
    const hits = term
      ? index
          .map((i) => {
            const head = norm(i.title + " " + i.id + " " + (i.aliases || "")),
              text = norm(i.description + " " + i.group + " " + data[i.section][0])
            return [
              i,
              words.every((w) => head.includes(w) || text.includes(w))
                ? 1 +
                  words.filter((w) => head.includes(w)).length +
                  (head.startsWith(term) ? 3 : 0)
                : 0,
            ]
          })
          .filter((x) => x[1])
          .sort((a, b) => b[1] - a[1])
          .map((x) => x[0])
      : [
          "foundations/logo",
          "foundations/colour",
          "foundations/motion-system",
          "components/button",
          "product/group",
          "resources/downloads",
        ].map((a) => index.find((i) => i.url === a))
    results.innerHTML =
      `<div class="caption" role="status">${term ? "Найдено · " + hits.length : "Быстрый доступ"}</div>` +
      hits
        .filter(Boolean)
        .map((i) =>
          path(
            i.url,
            icon(i.icon || "shapes", 20) +
              `<strong>${i.title}</strong><small>${data[i.section][0]}</small>`
          )
        )
        .join("") +
      (hits.length ? "" : "<p>Попробуйте другое слово, например «баланс».</p>")
    results.scrollTop = 0
  }
  input.oninput = fill
  fill()
  finder.showModal()
  input.focus()
  finder.onkeydown = (e) => {
    const links = [...results.querySelectorAll("a")],
      at = links.indexOf(document.activeElement)
    if (e.key === "Enter" && at === -1 && document.activeElement === input)
      links[0]?.click()
    if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault()
      ;(links[at + (e.key === "ArrowDown" ? 1 : -1)] || input).focus()
    }
  }
}

function menu() {
  drawer.innerHTML = `<div class="drawer-top">${path("", logo())}${control("x", "Закрыть", "close")}</div><div class="drawer-links">${path("", "Вдохновение")}${path("direction", "Гайд")}${path("case", "Кейс")}${path("product/group", "Демо")}${path("resources/downloads", "Скачать")}</div>${side()}`
  drawer.showModal()
}

document.addEventListener("click", (e) => {
  if (e.target.closest('a[href^="#/"]')) [finder, drawer, light].forEach((d) => d.close())
  const t = e.target.closest("[data-nav],[data-art],[data-width]")
  if (!t) return
  if (t.hasAttribute("data-art")) return showArt(+t.dataset.art)
  if (t.dataset.width) return resizeDemo(t.dataset.width)
  const fn = {
    find,
    menu,
    expandDemo: toggleStage,
    close: () => t.closest("dialog").close(),
    prev: () => showArt(work - 1),
    next: () => showArt(work + 1),
    up: () => window.scrollTo(0, 0),
    link: () => copyText(location.href),
    reset: () => {
      resetPrototype()
      demo()
      feedback("Исходные данные восстановлены")
    },
  }
  fn[t.dataset.nav]?.()
})
;[drawer, light, finder].forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target === d) {
      const r = d.getBoundingClientRect()
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        d.close()
    }
  })
)

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && expanded && !document.querySelector("dialog[open]")) {
    toggleStage()
    return
  }
  if (
    ((e.metaKey || e.ctrlKey) && (e.code === "KeyK" || e.key.toLowerCase() === "k")) ||
    (e.key === "/" && !e.target.matches("input,textarea,select,[contenteditable]"))
  ) {
    if (document.querySelector("dialog[open]")) return
    e.preventDefault()
    find()
  }
})
window.addEventListener("hashchange", () => render())
render(true)
