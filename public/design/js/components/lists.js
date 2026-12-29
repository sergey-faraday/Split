/**
 * Avatars, rows of a list and tabs.
 *
 * @module components/lists
 */
import {
  ava,
  bill,
  btn,
  card,
  entries,
  face,
  faces,
  h,
  hint,
  i,
  iconAva,
  item,
  list,
  money,
  note,
  people,
  round,
  shot,
  tag,
  taxi,
  tickets,
  title,
} from "./kit.js"
import { press } from "./actions.js"
import { check, disclosure, radio, toggle } from "./choice.js"
import { section } from "./kit.js"

const add = section("Списки и навигация")

add(
  "avatar",
  "Аватар",
  "circle-user-round",
  "Инициалы, категорийная иконка или группа участников.",
  "Закрепите за человеком один цвет во всей группе. Для совпадающих имён добавьте вторую букву. Подписывайте полный состав рядом.",
  "Скройте инициалы от скринридера, если имя уже видно. Для самостоятельной группы дайте одну подпись.",
  card(`<div class="ds-row ds-center">${ava("С", "ds-avatar-sm ds-avatar-rose")}${face(1)}${ava("Д", "ds-avatar-lg ds-avatar-mint")}${iconAva("users")}</div>
      <hr class="ds-rule"><div class="ds-split">${faces}${title("3 участника")}</div>`)
)

add(
  "list-item",
  "Элемент списка",
  "list",
  "Значок, две строки текста и значение на противоположном краю.",
  "Поставьте самое важное в первую строку, пояснение во вторую. Сохраняйте ширину числа при длинной подписи.",
  "Объедините однородные строки в ul. Назовите категорию текстом, чтобы она читалась без значка.",
  card(
    `<ul class="ds-list">${[bill, tickets, taxi].map((row) => `<li>${row}</li>`).join("")}</ul>`
  )
)

add(
  "list-item-no-action",
  "Информационная строка",
  "list-minus",
  "Строка со значением без перехода и действия.",
  "В статичной строке оставьте имя, роль и результат. Стрелка нужна только при переходе.",
  "Состояние передавайте словами. Для статичной строки пропустите tabindex и роль кнопки.",
  card(
    list([
      item("Саша", "Баланс 0 ₽", face(0), tag("В расчёте", "success")),
      item("Петя", "К получению", face(1), money("2 000")),
      item("Дима", "Долг", face(2), money("2 000")),
    ])
  )
)

add(
  "list-item-checkbox",
  "Строка с флажком",
  "list-checks",
  "Выбор тех, кто участвует в общем расходе.",
  "Разрешите выбрать нескольких человек. Сразу пересчитайте доли и объясните, если никто не выбран.",
  "Оберните каждую строку в label. Выведите результат одним сообщением со статусом.",
  card(`<fieldset><legend class="ds-title">Разделить 6 000 ₽</legend>
    ${list(people.map((name, n) => item(name, "Участник", face(n), check(n !== 1), "label")))}</fieldset>${note()}`),
  (root) => {
    const boxes = [...root.querySelectorAll("input")]
    root.onchange = () => {
      const count = boxes.filter((box) => box.checked).length
      const share = count ? (6000 / count).toLocaleString("ru-RU") + " ₽" : ""
      boxes.forEach(
        (box) =>
          (box.closest("label").querySelector(".ds-help").textContent = box.checked
            ? share
            : "Без доли")
      )
      root.querySelector("[role=status]").textContent = count
        ? "На каждого по " + share
        : "Выберите хотя бы одного участника"
    }
    root.onchange()
  }
)

add(
  "list-item-radio",
  "Строка с радиокнопкой",
  "list-check",
  "Выбор одного человека из небольшого списка.",
  "Раскройте короткий список вариантов, когда их нужно сравнить. Для длинного списка используйте системный выбор.",
  "Одна легенда задаёт вопрос для всех строк. Перемещение стрелкой сразу выбирает соседнее значение.",
  card(
    `<fieldset><legend class="ds-title">Кто заплатил за ужин?</legend>${list(people.map((name, n) => item(name, n ? "Участник" : "Вы", face(n), radio(n, "ds-payer-choice"), "label")))}</fieldset>${note("Плательщик: Саша")}`
  ),
  (root) => {
    root.onchange = (e) =>
      (root.querySelector("[role=status]").textContent =
        "Плательщик: " + e.target.closest("label").querySelector(".ds-title").textContent)
  }
)

add(
  "list-item-switch",
  "Строка с переключателем",
  "list-filter",
  "Настройка с описанием, которая применяется сразу.",
  "Оставьте короткое название слева и переключатель справа. В пояснении укажите, что именно изменится.",
  "Вся строка активна. Оставьте один фокусируемый элемент и видимое состояние переключателя.",
  card(
    list([
      item("Расходы", "Показывать суммы", "", toggle(true), "label"),
      item("Категории", "Показывать значки", "", toggle(), "label"),
    ]) + taxi
  ),
  (root) => {
    const [amount, icons] = root.querySelectorAll("input")
    const money = root.querySelector(".ds-money"),
      original = money.textContent
    root.onchange = () => {
      money.textContent = amount.checked ? original : "•••• ₽"
      root.querySelector(".ds-avatar").hidden = !icons.checked
    }
    root.onchange()
  }
)

add(
  "list-item-icon-button",
  "Строка с иконкой действия",
  "badge-plus",
  "Одно дополнительное действие для конкретного объекта.",
  "Отделите компактное действие от текста строки. Покажите, к какому объекту относится результат.",
  "Включите название объекта в имя кнопки и обозначьте активное состояние через aria-pressed.",
  card(
    item(
      "Минск",
      "3 участника",
      iconAva("train-front", "mint"),
      hint(
        round(
          "pin",
          "Закрепить Минск",
          'aria-pressed="false" data-off="Минск откреплён" data-on="Минск закреплён в начале списка"'
        ),
        "Закрепить вверху",
        "Открепить группу"
      )
    ) + note("Закрепите часто используемую группу")
  ),
  press
)

add(
  "list-item-button",
  "Строка с кнопкой",
  "list-plus",
  "Подписанное действие для одной строки списка.",
  "Оставляйте одну команду. Если длинный текст не помещается, перенесите кнопку под описание.",
  "Состояние раскрытия связано с блоком подробностей через aria-controls. Сама строка не перехватывает фокус.",
  shot(
    card(
      item(
        "Такси",
        "1 500 ₽",
        iconAva("car-front"),
        btn(
          "Доли",
          "sm",
          'aria-controls="ds-shares" aria-expanded="false" data-open="Доли" data-close="Скрыть"'
        )
      )
    ) +
      `<div class="ds-card" data-panel id="ds-shares" inert>${entries([
        ["Дима", "500 ₽"],
        ["Петя", "1 000 ₽"],
      ])}</div>`
  ),
  disclosure
)

const navLinks = [
  ["receipt", "Расходы", "3 записи", "list-item"],
  ["users", "Участники", "Саша, Петя, Дима", "list-item-no-action"],
  ["calculator", "Расчёт", "Кто кому сколько должен", "table"],
]
const navRow = ([ic, text, sub, id]) =>
  item(
    text,
    sub,
    iconAva(ic, "mint"),
    i("chevron-right", 20),
    "a",
    `href="#/components/${id}"`
  )

add(
  "list-item-navigation",
  "Строка-переход",
  "list-tree",
  "Переход к связанному разделу или записи.",
  "Соберите подпись, пояснение и стрелку в одну ссылку. Стрелка справа указывает на переход к деталям.",
  "Ссылка занимает всю ширину. Сохраняйте один шаг Tab на строку и не вкладывайте другие действия.",
  card(`<nav aria-label="Разделы группы">${list(navLinks.map(navRow))}</nav>`)
)

add(
  "navigation-option",
  "Вариант перехода",
  "waypoints",
  "Выбор следующего шага с пояснением результата.",
  "Опишите задачу с точки зрения человека. Два или три самостоятельных маршрута можно сравнить на одном экране.",
  "Объедините ссылки в подписанный nav и обозначьте каждый маршрут уникальным текстом.",
  shot(
    `${h("С чего начнём?")}<nav class="ds-stack ds-tight" aria-label="Начало работы">${[
      ["users", "Создать группу", "Задать название", "field"],
      ["receipt", "Записать расход", "Начать с суммы", "expressive-money-input"],
    ]
      .map((row) => card(navRow(row)))
      .join("")}</nav>`
  )
)

add(
  "tabs",
  "Вкладки",
  "panels-top-left",
  "Связанные разделы на одном уровне внутри группы.",
  "Сохраняйте названия короткими. Структура страницы и заголовок группы остаются на месте при смене вкладки.",
  "Используйте tablist, tab и tabpanel. Стрелки переключают вкладки по кругу, Home и End выбирают крайние.",
  card(`<div class="ds-tabs" role="tablist" aria-label="Минск">${[
    "Итог",
    "Расходы",
    "Люди",
  ]
    .map(
      (t, n) =>
        `<button type="button" role="tab" id="ds-tab-${n}" aria-controls="ds-view-${n}" aria-selected="${!n}" tabindex="${n ? -1 : 0}">${t}</button>`
    )
    .join("")}</div>
      ${[
        `<div class="ds-hero">${title("Всего расходов")}<span class="ds-money ds-amount">13 500 ₽</span></div>`,
        list([bill, tickets, taxi]),
        list(
          people.map((person, n) => item(person, n ? "Участник" : "Создатель", face(n)))
        ),
      ]
        .map(
          (content, n) =>
            `<div tabindex="0" role="tabpanel" id="ds-view-${n}" aria-labelledby="ds-tab-${n}" ${n ? "hidden" : ""}>${content}</div>`
        )
        .join("")}`),
  (root) => {
    const tabs = [...root.querySelectorAll("[role=tab]")],
      strip = tabs[0].parentElement
    const marker = document.createElement("span")
    marker.className = "ds-tab-marker"
    marker.setAttribute("aria-hidden", "true")
    function place(smooth = false) {
      const tab = strip.querySelector("[aria-selected=true]")
      // The position depends on wrapped tabs and on the loaded font.
      const x = tab.offsetLeft,
        y = tab.offsetTop + tab.offsetHeight - marker.offsetHeight
      marker.classList.toggle("is-moving", smooth)
      marker.style.transform =
        "translate(" + x + "px," + y + "px) scaleX(" + tab.offsetWidth + ")"
    }
    if (typeof ResizeObserver === "function") {
      strip.append(marker)
      strip.dataset.indicator = ""
      place()
      const resize = new ResizeObserver(() => {
        if (!root.isConnected) return resize.disconnect()
        place()
      })
      ;[strip, ...tabs].forEach((element) => resize.observe(element))
    }
    function select(index, smooth = false) {
      tabs.forEach((tab, n) => {
        tab.setAttribute("aria-selected", String(n === index))
        tab.tabIndex = n === index ? 0 : -1
        root.querySelector("#" + tab.getAttribute("aria-controls")).hidden = n !== index
      })
      if (marker.isConnected) place(smooth)
      tabs[index].focus()
    }
    tabs.forEach((tab, n) => {
      tab.onclick = (event) => select(n, event.detail > 0)
      tab.onkeydown = (e) => {
        const next = {
          Home: 0,
          End: tabs.length - 1,
          ArrowRight: (n + 1) % tabs.length,
          ArrowLeft: (n + tabs.length - 1) % tabs.length,
        }[e.key]
        if (next !== undefined) {
          e.preventDefault()
          select(next)
        }
      }
    })
  }
)
