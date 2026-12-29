/**
 * Spending by category: the ring, the rows and their shared highlight.
 *
 * @module prototype/chart
 */
import { categories, categoryIcons } from "./data.js"
import { blank, btn, icon } from "./parts.js"
import { money } from "./format.js"
import { store } from "./store.js"

function categoryWheel(records) {
  // Real proportions. Only the stroke emphasis changes on hover or focus.
  let start = 0
  const segment = ({ n, i }) => {
    const share = (n * 100) / store.state.total,
      gap = records.length === 1 ? 0 : Math.min(0.7, share * 0.12)
    const offset = -(start + gap / 2)
    start += share
    const arc = `cx="100" cy="100" r="78" pathLength="100" stroke-dasharray="${share - gap} ${100 - share + gap}" stroke-dashoffset="${offset}"`
    // The transparent hit target stays still when its visible sector enlarges.
    return `<g data-sector="${i}"><circle data-slice="${i}" class="pr-fill${i}" ${arc}/><circle class="pr-hit" ${arc}/></g>`
  }
  return `<div class="pr-wheel" aria-hidden="true">
      <svg viewBox="0 0 200 200" fill="none" class="pr-ring"><g transform="rotate(-90 100 100)">${records.map(segment).join("")}</g></svg>
      <div class="pr-emblems"><i>${icon(store.g.symbol, 36)}</i>${records.map(({ i }) => `<i data-emblem="${i}">${icon(categoryIcons[i], 32)}</i>`).join("")}</div>
    </div>`
}

/** The ring and the list of categories. */
export function categoryRows() {
  if (!store.state.total)
    return blank(
      "chart-pie",
      "Нет расходов",
      "Здесь будет разбивка по категориям.",
      btn("go:expense", "Добавить расход")
    )
  const records = store.state.charges
    .map((n, i) => ({ n, i }))
    .filter((r) => r.n)
    .sort((a, b) => b.n - a.n)
  return `<div class="pr-categories"><div class="pr-bar" aria-hidden="true">${records.map(({ n, i }) => `<i class="pr-fill${i}" style="flex:${n}"></i>`).join("")}</div>
      ${categoryWheel(records)}
      <div class="pr-rows">${records
        .map(
          ({
            n,
            i,
          }) => `<button class="pr-item" type="button" data-category="${i}" data-pr="category:${i}"><span class="pr-dot pr-fill${i}"></span>
        <span class="pr-main"><strong>${categories[i]}</strong><small>${((n * 100) / store.state.total).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%</small></span>
        <b>${money(n)}</b>${icon("chevron-right", 16)}</button>`
        )
        .join(
          ""
        )}</div><div class="pr-pair pr-total">Всего <b>${money(store.state.total)}</b></div></div>`
}

/** Highlights a sector together with its row. */
export function wireChart(chart) {
  let active = null
  function highlight(el) {
    const next = el?.closest?.("[data-sector],[data-category]")
    const value = next?.dataset.sector ?? next?.dataset.category ?? null
    if (active === value) return
    active = value
    chart.classList.toggle("pr-exploring", active !== null)
    chart.querySelectorAll("[data-slice],[data-category],[data-emblem]").forEach((n) => {
      n.classList.toggle(
        "pr-picked",
        (n.dataset.slice ?? n.dataset.category ?? n.dataset.emblem) === active
      )
    })
  }
  const hover = window.matchMedia?.("(hover: hover) and (pointer: fine)")
  chart.addEventListener("pointerover", (e) => {
    if (e.pointerType === "mouse" && hover?.matches) highlight(e.target)
  })
  chart.addEventListener("pointerleave", () => highlight(null))
  chart.addEventListener("focusin", (e) => highlight(e.target))
  chart.addEventListener("focusout", () => highlight(null))
  chart.querySelector(".pr-ring").addEventListener("click", (e) => {
    const sector = e.target.closest("[data-sector]")
    if (!sector) return
    const row = chart.querySelector('[data-category="' + sector.dataset.sector + '"]')
    row.focus({ preventScroll: true })
    row.click()
  })
}
