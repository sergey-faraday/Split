/**
 * Checkboxes, switches, selects, menus and filters.
 *
 * @module components/choice
 */
import {
  bill,
  card,
  error,
  faces,
  field,
  grow,
  h,
  help,
  i,
  iconAva,
  item,
  list,
  note,
  people,
  round,
  segments,
  shot,
  taxi,
  tickets,
} from "./kit.js"
import { section } from "./kit.js"

const add = section("Выбор")

/** A checkbox. */
export const check = (checked, attrs = "") =>
  `<input class="ds-check" type="checkbox" ${checked ? "checked" : ""} ${attrs}>`

/** A switch. */
export const toggle = (checked = false) =>
  `<input class="ds-toggle" type="checkbox" role="switch" ${checked ? "checked" : ""}>`

/** A radio button. */
export const radio = (index, name = "ds-mode") =>
  `<input type="radio" class="ds-check" name="${name}" value="${index}" ${!index ? "checked" : ""}>`

add(
  "checkbox",
  "Флажок",
  "square-check",
  "Выбор одного или сразу нескольких независимых пунктов.",
  "Для длинных списков дайте действие «Все участники». Если отмечена часть списка, у общего флажка есть промежуточное состояние.",
  "Используйте нативный checkbox с indeterminate. Объедините варианты общей легендой, а текст сделайте частью цели.",
  card(`<fieldset><legend class="ds-title">Кто делит ужин?</legend>
      <label class="ds-item">${check(false)}Все участники</label>
      <div class="ds-row">${people.map((person, n) => `<label class="ds-row">${check(n !== 1)}${person}</label>`).join("")}</div>
      </fieldset>${note()}`),
  (root) => {
    const [all, ...others] = root.querySelectorAll("input")
    root.onchange = (e) => {
      if (e?.target === all) others.forEach((input) => (input.checked = all.checked))
      const count = others.filter((input) => input.checked).length
      all.checked = count === others.length
      all.indeterminate = count > 0 && !all.checked
      root.querySelector("[role=status]").textContent = count
        ? "Выбрано " + count + " из " + others.length
        : "Выберите хотя бы одного участника"
    }
    root.onchange()
  }
)

add(
  "switch",
  "Переключатель",
  "toggle-right",
  "Включает и выключает настройку сразу.",
  "Опишите настройку короткой фразой. После переключения обновляйте зависимые элементы без дополнительной кнопки.",
  "Оставьте подпись неизменной. Роль switch и состояние checked передают скринридеру текущее положение.",
  card(item("Показывать суммы", "В списке расходов", "", toggle(true), "label") + bill),
  (root) => {
    const amount = root.querySelector(".ds-money"),
      full = amount.textContent
    root.onchange = (e) => (amount.textContent = e.target.checked ? full : "•••• ₽")
  }
)

for (const segmented of [false, true]) {
  const labels = ["Поровну", "Вручную"]
  add(
    segmented ? "segmented-control" : "radio",
    segmented ? "Сегменты" : "Радиогруппа",
    segmented ? "columns-2" : "circle-dot",
    segmented
      ? "Компактный выбор одного режима из двух или трёх."
      : "Взаимоисключающие варианты ответа с короткими пояснениями.",
    segmented
      ? "Дайте вариантам короткие подписи. Используйте сегменты для смены режима одного действия."
      : "Группируйте ответы под одним вопросом. Отмечайте по умолчанию только ожидаемый вариант.",
    "У всех вариантов одно имя. Внутри группы работают клавиши со стрелками. Выбор считывается нативно.",
    card(
      (segmented
        ? segments("ds-mode", labels, "Как разделить такси")
        : `<fieldset><legend class="ds-title">Как разделить такси?</legend>${list(labels.map((name, n) => item(name, n ? "Указать долю каждого" : "На всех поровну", radio(n), "", "label")))}</fieldset>`) +
        `<div class="ds-bubble" role="status">Дима и Петя по 750 ₽</div>`
    ),
    (root) => {
      root.onchange = (e) =>
        (root.querySelector("[role=status]").textContent =
          e.target.value === "0" ? "Дима и Петя по 750 ₽" : "Дима: 500 ₽, Петя: 1 000 ₽")
    },
    "radio group toggle"
  )
}

add(
  "select",
  "Выпадающий список",
  "chevrons-up-down",
  "Выбор одного значения. Галочка отмечает текущий вариант, подсветка следует за курсором и стрелками.",
  "Покажите, кто оплатил расход. Если плательщик неизвестен, оставьте поле пустым до выбора. Попробуйте длинное имя и прокрутку в настройках примера.",
  "Откройте список пробелом или стрелкой. Введите начало имени и нажмите Enter. Escape закроет список без изменений. В форме значение хранится в select.",
  shot(
    field(
      "ds-payer",
      "Кто заплатил?",
      `<select id="ds-payer" name="payer" data-people="true" required>${people.map((name) => `<option>${name}</option>`).join("")}</select>${i("chevron-down")}`,
      error("ds-payer-error")
    ) + note("Плательщик: Саша. Оплачено 6 000 ₽.")
  ),
  (root) => {
    const select = root.querySelector("select")
    select.addEventListener("change", () => {
      select.removeAttribute("aria-invalid")
      select.removeAttribute("aria-describedby")
      root.querySelector("[role=alert]").hidden = true
      root.querySelector("[role=status]").textContent =
        "Плательщик: " + select.value + ". Оплачено 6 000 ₽."
    })
    window.SochSelect?.init(root)
  },
  "select combobox dropdown плательщик"
)

/** Opens and closes a panel next to its button. */
export function disclosure(root) {
  const trigger = root.querySelector("[aria-expanded]"),
    content = root.querySelector("[data-panel]")
  function show(open) {
    const rect = trigger.getBoundingClientRect()
    content.style.transformOrigin =
      rect.left +
      rect.width / 2 -
      content.parentElement.getBoundingClientRect().left +
      "px top"
    trigger.setAttribute("aria-expanded", String(open))
    content.toggleAttribute("inert", !open)
    if (trigger.dataset.open)
      trigger.textContent = open ? trigger.dataset.close : trigger.dataset.open
  }
  trigger.onclick = () => {
    trigger.focus({ preventScroll: true })
    show(content.hasAttribute("inert"))
  }
  root.onkeydown = (e) => {
    if (e.key === "Escape" && !content.hasAttribute("inert")) {
      show(false)
      trigger.focus()
    }
  }
}

add(
  "dropdown",
  "Меню действий",
  "ellipsis",
  "Несколько дополнительных команд за одной кнопкой.",
  "Оставьте частую команду на экране. Дополнительные действия открывайте рядом с кнопкой на карточке группы.",
  "Стрелки и первые буквы перемещают фокус, Enter и пробел запускают действие. Escape возвращает фокус на кнопку. Tab закрывает меню и продолжает обход страницы.",
  card(`<div class="ds-menu-head">
        ${iconAva("train-front")}${grow("Минск " + i("star", 16), "3 участника")}
        ${round("ellipsis", "Действия с группой «Минск»", 'id="ds-options-trigger" aria-expanded="false" aria-haspopup="menu" aria-controls="ds-options"')}
        <div class="ds-menu" data-panel="menu" role="menu" id="ds-options" aria-labelledby="ds-options-trigger" inert>
          <button type="button" role="menuitem" tabindex="-1">${i("star", 20)}<span>В избранное</span></button>
          <a role="menuitem" tabindex="-1" href="#/components/list-item-checkbox">${i("users", 20)}Выбрать участников</a>
          <a role="menuitem" tabindex="-1" href="#/components/table">${i("calculator", 20)}Проверить расчёт</a>
        </div>
      </div>
      <div class="ds-menu-total ds-split"><div>${help("Общие расходы")}${h("13 500 ₽")}</div>${faces}</div>
      <span class="ds-sr" role="status"></span>`),
  (root) => {
    const head = root.querySelector(".ds-menu-head"),
      trigger = head.querySelector("[aria-haspopup]")
    const menu = head.querySelector("[role=menu]"),
      items = [...menu.children]
    let listeners
    function close(restore = false) {
      listeners?.abort()
      listeners = null
      trigger.setAttribute("aria-expanded", "false")
      if (restore) trigger.focus({ preventScroll: true })
      menu.setAttribute("inert", "")
    }
    function position() {
      const rect = head.getBoundingClientRect()
      const top = document.getElementById("topbar")?.getBoundingClientRect().bottom || 0
      if (!head.isConnected || rect.bottom < top || rect.top > innerHeight) return close()
      const above = rect.top - top - 16,
        below = innerHeight - rect.bottom - 16
      const up = below < menu.scrollHeight + 2 && above > below
      menu.toggleAttribute("data-above", up)
      menu.style.maxHeight = Math.max(64, up ? above : below) + "px"
    }
    function open(index) {
      if (!listeners) {
        listeners = new AbortController()
        const { signal } = listeners
        document.addEventListener(
          "pointerdown",
          (e) => {
            if (!menu.contains(e.target) && !trigger.contains(e.target)) close()
          },
          { capture: true, signal }
        )
        window.addEventListener("resize", position, { signal })
        window.addEventListener("scroll", position, { passive: true, signal })
        window.addEventListener("hashchange", () => close(), { signal })
        trigger.setAttribute("aria-expanded", "true")
        menu.removeAttribute("inert")
        position()
      }
      if (listeners) items[index].focus()
    }
    trigger.onclick = () => (listeners ? close(true) : open(0))
    head.addEventListener("focusout", (e) => {
      if (e.relatedTarget && !head.contains(e.relatedTarget)) close()
    })
    head.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const index = items.indexOf(e.target),
        last = items.length - 1
      if (listeners && e.key === "Tab") return close(true)
      if (listeners && e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        close(true)
        return
      }
      if (index >= 0 && (e.key === " " || e.key === "Enter")) {
        e.preventDefault()
        items[index].click()
        return
      }
      let next
      if (e.key === "ArrowDown") next = index === last ? 0 : index + 1
      else if (e.key === "ArrowUp") next = index <= 0 ? last : index - 1
      else if (listeners && e.key === "Home") next = 0
      else if (listeners && e.key === "End") next = last
      else if (listeners && e.key.length === 1) {
        const order = items.slice(index + 1).concat(items.slice(0, index + 1))
        next = items.indexOf(
          order.find((item) =>
            item.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())
          )
        )
      }
      if (next >= 0) {
        e.preventDefault()
        open(next)
      }
    }
    menu.onclick = (e) => {
      const item = e.target.closest("[role=menuitem]")
      if (!item) return
      if (item === items[0]) {
        const added = head.toggleAttribute("data-favorite")
        item.querySelector("span").textContent = added
          ? "Убрать из избранного"
          : "В избранное"
        root.querySelector("[role=status]").textContent = added
          ? "Минск в избранном"
          : "Минск убран из избранного"
      }
      close(true)
    }
  },
  "menu"
)

add(
  "chip",
  "Фильтр",
  "sliders-horizontal",
  "Компактный выбор категории для списка расходов.",
  "Оставьте быстрый способ вернуть все записи. Показывайте число или сумму найденных расходов рядом с результатом.",
  "Озвучивайте состояние через aria-pressed и объявляйте итог один раз после изменения выбора.",
  card(
    `<div class="ds-row" role="group" aria-label="Категория">${["Все", "Еда", "Транспорт"].map((name, n) => `<button class="ds-chip" type="button" aria-pressed="${!n}">${name}</button>`).join("")}</div>${list([bill, tickets, taxi])}${note("Всего 13 500 ₽")}`
  ),
  (root) => {
    const buttons = [...root.querySelectorAll("button")],
      rows = [...root.querySelectorAll(".ds-item")]
    buttons.forEach(
      (button, n) =>
        (button.onclick = () => {
          buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)))
          rows.forEach(
            (row) =>
              (row.hidden = n !== 0 && !row.textContent.includes(button.textContent))
          )
          root.querySelector("[role=status]").textContent =
            "Всего " + ["13 500", "6 000", "7 500"][n] + " ₽"
        })
    )
  },
  "filter"
)
