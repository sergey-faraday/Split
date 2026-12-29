/**
 * The page of a component: a live example, its settings and the HTML to copy.
 *
 * The order of the imports is the order of the groups in the catalogue.
 *
 * @module components
 */
import { draw, examples } from "./kit.js"
import { icon } from "../icons.js"
import "./actions.js"
import "./fields.js"
import "./choice.js"
import "./lists.js"
import "./data.js"
import "./media.js"
import "./messages.js"
import "./dialogs.js"
import "./progress.js"

const { copyText } = window

// Variants change the markup before it is wired. What a visitor types never gets into the code.
const amountStates = [
  ["Состояние", ["Заполнено", "Пусто", "Ошибка", "Только чтение", "Недоступно"]],
]

const settings = {
  button: [
    ["Вид", ["Основная", "Вторичная", "Текстовая", "Тёмная"]],
    ["Размер", ["Большая", "Средняя", "Малая"]],
    ["Состояние", ["Активна", "Недоступна"]],
  ],
  "text-input": [["Состояние", ["Пусто", "Заполнено", "Только чтение", "Недоступно"]]],
  select: [
    ["Состояние", ["Выбрано", "Пусто", "Ошибка", "Недоступно"]],
    ["Варианты", ["Три имени", "Длинный список"]],
  ],
  "money-input": amountStates,
  "expressive-money-input": amountStates,
  "input-group": amountStates,
  field: [["Состояние", ["Пусто", "Заполнено", "Ошибка"]]],
  card: [["Фон", ["Лаймовый", "Розовый", "Сливовый"]]],
  "icon-button": [
    ["Форма", ["С фоном", "Без фона"]],
    ["Состояние", ["Обычная", "Нажата", "Недоступна"]],
  ],
  "inline-prompt": [["Сумма", ["Обычная", "С копейками", "Предельная"]]],
  "list-item": [["Содержание", ["Обычное", "Длинное название", "Одна запись"]]],
}

function configure(id, widget, [first, second, third]) {
  if (id === "button") {
    const button = widget.querySelector("button")
    button.className = [
      "ds-btn",
      ["", "ds-btn-soft", "ds-btn-plain", "ds-btn-dark"][first],
      ["ds-btn-lg", "", "ds-btn-sm"][second],
    ]
      .filter(Boolean)
      .join(" ")
    button.disabled = !!third
    if (third)
      widget.querySelector("[role=status]").textContent = "Добавление расходов недоступно"
  } else if (id === "icon-button") {
    const button = widget.querySelector("button")
    if (first) button.className = "ds-btn ds-icon-btn ds-btn-plain"
    button.setAttribute("aria-pressed", String(second === 1))
    button.disabled = second === 2
    if (second)
      widget.querySelector("[role=status]").textContent =
        second === 1 ? button.dataset.on : "Избранное недоступно"
  } else if (id === "select") {
    const select = widget.querySelector("select"),
      status = widget.querySelector("[role=status]")
    if (second) {
      for (const name of [
        "Александра Константинопольская",
        "Миша",
        "Женя",
        "Вера",
        "Максим",
        "Оля",
        "Артём",
        "Лена",
        "Лёша",
      ])
        select.add(new Option(name))
    }
    if (first === 1 || first === 2) {
      const placeholder = new Option("Выберите участника", "", true, true)
      placeholder.disabled = placeholder.hidden = true
      select.prepend(placeholder)
      status.textContent = "Сумма расхода: 6 000 ₽."
    }
    if (first === 2) {
      const message = widget.querySelector("[role=alert]")
      message.textContent = "Укажите, кто оплатил расход."
      message.hidden = false
      select.setAttribute("aria-invalid", "true")
      select.setAttribute("aria-describedby", message.id)
    }
    select.disabled = first === 3
  } else if (id === "card") {
    const hero = widget.querySelector(".ds-hero")
    if (first === 1) hero.classList.add("ds-pink")
    if (first === 2) {
      hero.classList.add("ds-dark")
      hero.querySelector("a").classList.remove("ds-btn-dark")
    }
  } else if (id === "list-item") {
    if (first === 1)
      widget.querySelector(".ds-title").textContent =
        "Поздний ужин в ресторане рядом с вокзалом"
    if (first === 2)
      widget.querySelectorAll("li:not(:first-child)").forEach((li) => li.remove())
  } else if (id === "inline-prompt") {
    widget.querySelector(".ds-money").textContent = [
      "13 500 ₽",
      "13 500,45 ₽",
      "20 000 000 000,00 ₽",
    ][first]
  } else if (first) {
    const input = widget.querySelector("input")
    const mode = settings[id][0][1][first]
    const amount = input.classList.contains("ds-num")
    if (mode === "Ошибка") {
      const message = widget.querySelector("[role=alert]")
      input.setAttribute("aria-invalid", "true")
      input.closest(".ds-field").dataset.invalid = "true"
      message.hidden = false
      message.textContent = amount
        ? "Введите сумму больше нуля."
        : "Введите название группы."
      input.defaultValue = amount ? "0" : ""
    } else {
      input.defaultValue =
        mode === "Пусто" ? "" : amount ? input.value : id === "field" ? "Минск" : "Ужин"
      input.readOnly = mode === "Только чтение"
      input.disabled = mode === "Недоступно"
    }
  }
}

/** Shows the page of one component. */
export function mount(el, id) {
  const example = examples.get(id)
  if (!example) return
  const { markup, setup, usage, a11y } = example
  const html = draw(markup).trim()
  const script = setup
    ? "\n<script>\n(" +
      setup.toString() +
      ")(document.currentScript.previousElementSibling);\n<" +
      "/script>"
    : ""
  const variants = settings[id] || []
  const controls = variants
    .map(
      ([label, choices]) =>
        `<label>${label}<select>${choices.map((value, n) => `<option value="${n}">${value}</option>`).join("")}</select></label>`
    )
    .join("")
  const mutable =
    variants.length || setup || /<(input|select|textarea|details)\b/.test(html)
  el.innerHTML = `<div class="ds-doc">
      <div class="ds-play"><div class="ds-widget"></div></div>
      ${controls ? `<div class="ds-custom" role="group" aria-label="Настройки примера">${controls}</div>` : ""}
      <div class="ds-code">
        <div class="ds-code-head">
          <button type="button" aria-expanded="false" aria-controls="ds-source-${id}">${icon("chevron-down", 18)}Код примера</button>
          <div class="ds-code-actions">
            ${mutable ? `<button type="button" title="Сбросить пример" aria-label="Сбросить пример" data-restore>${icon("rotate-ccw", 17)}</button>` : ""}
            <button type="button" data-copy>${icon("copy", 17)}Скопировать HTML</button>
          </div>
        </div>
        <pre hidden class="ds-source" id="ds-source-${id}"></pre>
      </div>
      <div class="ds-rules"><section><h3>Применение</h3><p>${usage}</p></section><section><h3>Доступность</h3><p>${a11y}</p></section></div>
    </div>`

  const stage = el.querySelector(".ds-play"),
    source = el.querySelector(".ds-source")
  const toggle = el.querySelector(".ds-code-head [aria-expanded]"),
    reset = el.querySelector("[data-restore]")
  const selects = [...el.querySelectorAll(".ds-custom select")]
  function render() {
    const widget = document.createElement("div")
    widget.className = "ds-widget"
    widget.innerHTML = "\n" + html + "\n"
    if (selects.length)
      configure(
        id,
        widget,
        selects.map((s) => s.selectedIndex)
      )
    const dependencies = [
      "Подключите fonts.css, tokens.css, components.css, motion.css и shared.js.",
    ]
    if (id === "select")
      dependencies.push("Подключите select.css и select.js для фирменного списка.")
    if (widget.querySelector("img"))
      dependencies.push("Положите папку assets рядом с HTML.")
    if (widget.querySelector('a[href^="#/"]'))
      dependencies.push("Ссылки ведут в библиотеку. Для другого сайта замените href.")
    source.textContent =
      "<!-- " + dependencies.join(" ") + " -->\n" + widget.outerHTML + script
    stage.replaceChildren(widget)
    if (setup) setup(widget)
    if (selects.length) window.SochSelect?.init(el.querySelector(".ds-custom"))
  }
  render()
  selects.forEach((select) => (select.onchange = render))
  if (reset)
    reset.onclick = () => {
      selects.forEach((select) => (select.selectedIndex = 0))
      render()
    }
  toggle.onclick = () => {
    source.hidden = !source.hidden
    toggle.setAttribute("aria-expanded", String(!source.hidden))
  }
  el.querySelector(".ds-code-head [data-copy]").onclick = () =>
    copyText(source.textContent)
}

export { items } from "./kit.js"
