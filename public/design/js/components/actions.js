/**
 * Buttons and links.
 *
 * The handler of an example is copied together with its HTML, so it uses nothing outside itself.
 *
 * @module components/actions
 */
import {
  ava,
  btn,
  card,
  field,
  grow,
  h,
  hint,
  i,
  iconAva,
  link,
  note,
  round,
  shot,
  symbols,
} from "./kit.js"
import { section } from "./kit.js"

const add = section("Действия")

add(
  "button",
  "Кнопка",
  "mouse-pointer-click",
  "Главное действие, дополнительный выбор и ожидание ответа.",
  "Назовите действие глаголом. Оставьте на экране одну акцентную кнопку. На время запроса блокируйте повторное нажатие.",
  "Кнопка работает по Enter и пробелу. Сохраните фокус при загрузке и сообщите результат в отдельном регионе со статусом.",
  shot(`<div class="ds-row ds-center">${btn(i("plus") + "Добавить расход", "lg", "data-add")}</div>
      ${note("В группе пока нет расходов")}`),
  (root) => {
    const add = root.querySelector("[data-add]")
    const label = add.innerHTML,
      status = root.querySelector("[role=status]")
    let count = 0
    add.onclick = () => {
      if (add.hasAttribute("aria-busy")) return
      // Keep the width of the button while its label is shorter.
      const { offsetWidth, offsetHeight } = add
      add.style.minInlineSize = "min(100%, " + offsetWidth + "px)"
      add.style.minBlockSize = offsetHeight + "px"
      add.setAttribute("aria-busy", "true")
      add.setAttribute("aria-disabled", "true")
      add.innerHTML = '<span class="ds-spinner" aria-hidden="true"></span> Добавляем'
      status.textContent = "Сохраняем расход…"
      setTimeout(() => {
        add.removeAttribute("aria-busy")
        add.removeAttribute("aria-disabled")
        add.innerHTML = label
        add.style.removeProperty("min-inline-size")
        add.style.removeProperty("min-block-size")
        status.textContent = "Расход добавлен. Всего расходов в группе: " + ++count
      }, 1050)
    }
  },
  "primary secondary loading CTA"
)

/** Adds feedback to an icon button that can stay pressed. */
export function press(root) {
  const button = root.querySelector("button")
  const hint = button.closest(".ds-hint")
  const dismiss = () => (hint.dataset.dismissed = "true")
  hint.onpointerenter = (event) => {
    if (event.pointerType !== "touch") delete hint.dataset.dismissed
  }
  button.onfocus = () => {
    delete hint.dataset.dismissed
  }
  button.onkeydown = (event) => {
    if (event.key === "Escape") dismiss()
  }
  button.onclick = () => {
    dismiss()
    const active = button.getAttribute("aria-pressed") === "true"
    button.setAttribute("aria-pressed", String(!active))
    root.querySelector("[role=status]").textContent = active
      ? button.dataset.off
      : button.dataset.on
  }
}

add(
  "icon-button",
  "Кнопка с иконкой",
  "star",
  "Компактное действие для знакомого символа.",
  "Выберите узнаваемый знак. Для необратимых действий используйте текст и отдельное подтверждение.",
  "Дайте кнопке постоянное имя и меняйте aria-pressed. Оставьте область нажатия не меньше 44 × 44 px.",
  card(
    `<div class="ds-item">${iconAva("map-pin")}${grow("Минск", "3 участника")}${hint(round("star", "Избранное", 'aria-pressed="false" data-off="Группа удалена из избранного" data-on="Группа в избранном"'), "Добавить в избранное", "Убрать из избранного")}</div>${note("Добавьте группу в избранное")}`
  ),
  press
)

add(
  "circular-button",
  "Круглая кнопка",
  "circle-plus",
  "Одна из нескольких равнозначных быстрых команд.",
  "Соберите до трёх быстрых действий и подпишите каждое. Применяйте одинаковую форму для равных по значению команд.",
  "Текст внутри ссылки задаёт имя. При переходе по Tab контур охватывает весь элемент.",
  `<div class="ds-row ds-center">${[
    ["plus", "Расход", "money-input"],
    ["users", "Участники", "list-item-checkbox"],
    ["calculator", "Расчёт", "table"],
  ]
    .map(
      ([ic, t, id]) =>
        `<a class="ds-orb" href="#/components/${id}">${ava(i(ic, 27), "ds-avatar-lg ds-avatar-lime")}${t}</a>`
    )
    .join("")}</div>`
)

add(
  "link",
  "Ссылка",
  "link",
  "Переход к деталям внутри текста или под карточкой.",
  "Назовите место назначения. Используйте ссылку для перехода, кнопку для изменения данных.",
  "Подчёркивание сохраняется в покое. Текст ссылки сохраняет смысл даже вне абзаца.",
  card(
    `${h("Проверить сумму")}<p>Здесь собраны доли всех участников. Откройте ${link("таблицу расчёта", "table")}, чтобы сверить свой баланс.</p>`
  )
)

add(
  "copy-block",
  "Копирование",
  "copy",
  "Значение для отправки другу и явный результат копирования.",
  "Оставьте текст доступным для ручного выделения. Пока ссылка действует, любой участник группы может её скопировать.",
  "Подпишите поле только для чтения. Объявите копирование или причину сбоя, не перенося фокус без необходимости.",
  card(
    field(
      "ds-copy",
      "Текст для чата",
      '<input id="ds-copy" readonly value="Дима → Петя · 2 000 ₽">'
    ) +
      btn(symbols("copy", "check", 19) + "Скопировать") +
      note()
  ),
  (root) => {
    const value = root.querySelector("input"),
      live = root.querySelector("[role=status]"),
      button = root.querySelector("button")
    let timer
    button.onclick = async () => {
      if (button.hasAttribute("aria-busy")) return
      button.setAttribute("aria-busy", "true")
      clearTimeout(timer)
      try {
        await navigator.clipboard.writeText(value.value)
        live.textContent = "Скопировано"
        button.setAttribute("data-swapped", "")
        timer = setTimeout(() => button.removeAttribute("data-swapped"), 1600)
      } catch {
        button.removeAttribute("data-swapped")
        value.select()
        live.textContent = "Выделили текст. Скопируйте его вручную."
      } finally {
        button.removeAttribute("aria-busy")
      }
    }
  },
  "clipboard"
)

add(
  "media-button",
  "Управление анимацией",
  "circle-play",
  "Воспроизведение и пауза прямо на обложке.",
  "Поместите контроль в угол и оставьте основной объект свободным. По умолчанию учитывайте настройку уменьшения движения.",
  "Текст кнопки сообщает следующее действие. При включённой настройке уменьшения движения запуск возможен только вручную.",
  shot(`<div class="ds-media" data-paused="true"><img src="assets/sochtemsya-mark.svg" alt="Знак Сочтёмся">
      <button class="ds-btn ds-icon-btn" type="button" aria-label="Запустить анимацию">${symbols("play", "pause")}</button></div>`),
  (root) => {
    const media = root.querySelector(".ds-media"),
      control = media.querySelector("button")
    const reduced = () =>
      window.SochMotion?.reduced ??
      (matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset.motion === "reduce")
    function set(paused) {
      media.dataset.paused = String(paused)
      control.toggleAttribute("data-swapped", !paused)
      control.setAttribute(
        "aria-label",
        paused ? "Запустить анимацию" : "Поставить анимацию на паузу"
      )
    }
    set(reduced())
    media.addEventListener("soch-motion-change", () => {
      if (reduced()) set(true)
    })
    control.onclick = () => set(media.dataset.paused !== "true")
  },
  "play pause"
)
