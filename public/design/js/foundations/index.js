/**
 * The page of a topic and the behaviour of its controls.
 *
 * The order of the imports is the order of the topics in the menu.
 *
 * @module foundations
 */
import { a, btn, groups, views } from "./kit.js"
import { iconList, tags } from "./brand.js"
import { mountMotion } from "./motion.js"
import { icon } from "../icons.js"
import "./brand.js"
import "./interface.js"
import "./editorial.js"
import "./resources.js"
import "./about.js"

const { copyText, safe } = window

const tested = new Set()

/** Shows the page of one topic. */
export function mount(el, id) {
  const def = views.get(id)
  el.innerHTML = `<div class="brand-guide">${def.view()}<section class="b-note">${icon("info", 22)}<div><p>${def.tip}</p>${a(...def.related)}</div></section></div>`
  const root = el.firstElementChild,
    $ = (sel) => root.querySelector(sel),
    get = (key) => $('[data-control="' + key + '"]').value
  let selected = "receipt-text",
    limit = 60
  function update() {
    if (id === "grammar-and-style") {
      $(".b-line-sample p").style.inlineSize = get("measure") + "px"
      $(".b-line-sample .ds-phrase").textContent =
        "«" + (get("groupName").trim() || "Поездка в Минск") + "»."
      $(".b-sandbox [data-clip]").dataset.clip = $(".b-line-sample .ds-phrase").outerHTML
    }
    if (id === "colour") {
      const fg = groups[get("foreground")],
        bg = groups[get("background")]
      const light = (hex) =>
        hex
          .slice(1)
          .match(/../g)
          .map((x) => parseInt(x, 16) / 255)
          .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
          .reduce((sum, x, i) => sum + x * [0.2126, 0.7152, 0.0722][i], 0)
      const values = [light(fg), light(bg)].sort((a, b) => a - b),
        ratio = (values[1] + 0.05) / (values[0] + 0.05)
      Object.assign($(".b-check").style, { color: fg, background: bg })
      const result =
        ratio.toFixed(2).replace(".", ",") +
        "∶1 · " +
        (ratio >= 4.5
          ? "Подходит для текста"
          : ratio >= 3
            ? "Только крупный текст"
            : "Низкий контраст")
      $(".b-check span").textContent = result
      $(".b-check span").style.cssText =
        "display:inline-block;padding:6px 12px;background:white;color:var(--ink);border-radius:20px"
    }
    if (id === "typography") {
      const face = get("font")
      Object.assign($(".b-tester").style, {
        fontFamily: "var(--" + face + ")",
        fontWeight: get("weight"),
        fontSize: get("size") + "px",
      })
    }
    if (id === "padding") $(".b-padding").style.padding = get("pad") + "px"
    if (id === "tapestries") $(".b-weave").style.backgroundSize = get("repeat") + "px"
    if (id === "grid") {
      const count = +get("cols")
      $(".b-grid").style.gridTemplateColumns = "repeat(" + count + ",1fr)"
      $(".b-grid").innerHTML = "<i></i>".repeat(count)
      $(".b-grid-info").textContent =
        count + " кол. · Поля " + { 4: 16, 8: 24, 12: 32 }[count] + " px"
    }
    if (id === "icons") {
      const q = get("query").toLowerCase().trim().replaceAll(" ", "-")
      const tagged = Object.entries(tags)
        .filter(([k]) => q && (k.startsWith(q) || q.startsWith(k)))
        .flatMap(([, x]) => x.split(" "))
      const rows = iconList.filter((k) => k.includes(q) || tagged.includes(k))
      $("[data-count]").textContent = "Найдено · " + rows.length
      $(".b-icons").innerHTML = rows
        .slice(0, limit)
        .map(
          (k) =>
            `<button aria-pressed="${k === selected}" aria-label="${k}" title="${k}" data-glyph="${k}">${icon(k, 24)}<span>${k}</span></button>`
        )
        .join("")
      $("[data-do=load]").hidden = rows.length <= limit
      const raw = icon(selected, get("isize")).replace(' aria-hidden="true"', "")
      $(".b-selected").innerHTML =
        `<div>${icon(selected, 52)}<b>${selected}</b></div><div class="actions">${btn("copyIcon", "Копировать SVG", "copy")}<a class="pill primary" download="${selected}.svg" href="data:image/svg+xml;charset=utf-8,${encodeURIComponent(raw)}">${icon("download", 18)}Скачать</a></div><code>${safe(raw)}</code>`
    }
    if (id === "checklist") {
      root
        .querySelectorAll("[data-test]")
        .forEach((b) => (b.checked = tested.has(b.dataset.test)))
      $("progress").value = tested.size
      $("output").textContent = tested.size + " из 6"
    }
  }
  if ($(".mx-lab")) mountMotion($(".mx-lab"))
  root.addEventListener("input", (e) => {
    const t = e.target
    if (t.matches("[type=range]"))
      t.parentNode.querySelector("output").textContent = t.value
    if (t.matches("[data-test]")) tested[t.checked ? "add" : "delete"](t.dataset.test)
    if (t.dataset.control === "query") limit = 60
    update()
  })
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button")
    if (!b) return
    const { clip, glyph, do: action } = b.dataset
    if (clip) return copyText(clip)
    if (glyph) {
      selected = glyph
      update()
      $('[data-glyph="' + glyph + '"]')?.focus({ preventScroll: true })
      return
    }
    if (action === "load") {
      limit += 60
      update()
    }
    if (action === "copyIcon") copyText($(".b-selected code").textContent)
    if (action === "copyMarkup" || action === "install") copyText($("pre").textContent)
    if (action === "confirm")
      $("[data-confirm]").textContent = "Готово. Фокус остался на кнопке."
  })
  update()
  window.SochSelect?.init(root)
}

export { items, about, resources } from "./kit.js"
