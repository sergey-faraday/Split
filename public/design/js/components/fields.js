/**
 * Fields for text, money and dates.
 *
 * @module components/fields
 */
import {
  btn,
  card,
  error,
  face,
  field,
  grow,
  i,
  iconAva,
  info,
  item,
  list,
  note,
  people,
  round,
  shot,
  symbols,
} from "./kit.js"
import { section } from "./kit.js"

const add = section("Поля и формы")

add(
  "text-input",
  "Текстовое поле",
  "text-cursor-input",
  "Одна строка для названия, имени или короткого текста.",
  "Дайте полю видимую подпись. Внутри покажите пример. Удалите пробелы по краям при сохранении.",
  "Оставляйте минимум 16 px для набора на телефоне. Свяжите подсказку с полем через aria-describedby.",
  shot(
    field(
      "ds-expense",
      "Название расхода",
      '<input id="ds-expense" type="text" name="expense" placeholder="Например, ужин" aria-describedby="ds-name-tip">',
      info("ds-name-tip", "Так расход увидят все участники группы.")
    )
  ),
  null,
  "input"
)

add(
  "label",
  "Подпись поля",
  "tag",
  "Постоянное название поля и пометка о его обязательности.",
  "Пишите коротко и добавляйте единицу измерения, если она нужна. Для необязательного поля ставьте пометку рядом с названием.",
  "Атрибут for должен совпадать с уникальным id. Нажатие на подпись перемещает фокус в поле.",
  card(
    field(
      "ds-location",
      'Место <span class="ds-help">· необязательно</span>',
      '<input id="ds-location" placeholder="Например, Минск">'
    )
  )
)

add(
  "field",
  "Поле с проверкой",
  "list-checks",
  "Подпись, ввод, пояснение и ошибка в единой группе.",
  "Объясните ограничение до ввода. Проверьте значение при попытке сохранить и уберите ошибку после исправления.",
  "Соедините обе строки через aria-describedby. Обновите aria-invalid, поставьте фокус на первое поле с ошибкой.",
  `<form class="ds-form ds-stack" novalidate>${field("ds-group", "Название группы", '<input required id="ds-group" aria-describedby="ds-g-tip ds-g-error" placeholder="Минск">', info("ds-g-tip", "Будет видно всем участникам.") + error("ds-g-error"))}
      <button type="submit" class="ds-btn">Сохранить</button>${note()}</form>`,
  (root) => {
    const field = root.querySelector("input"),
      error = root.querySelector("[role=alert]"),
      status = root.querySelector("[role=status]")
    function check(invalid) {
      field.setAttribute("aria-invalid", String(invalid))
      field.closest(".ds-field").dataset.invalid = String(invalid)
      error.hidden = !invalid
      error.textContent = invalid ? "Введите название группы." : ""
    }
    field.oninput = () => {
      if (field.value.trim()) check(false)
      status.textContent = ""
    }
    root.querySelector("form").onsubmit = (e) => {
      e.preventDefault()
      const name = field.value.trim()
      check(!name)
      if (!name) return field.focus()
      field.value = name
      const title = document.createElement("span")
      title.className = "ds-phrase"
      title.textContent = "«" + name + "»"
      status.replaceChildren("Группа ", title, " сохранена")
    }
  }
)

add(
  "text-area",
  "Многострочный текст",
  "align-left",
  "Свободный комментарий с видимым остатком символов.",
  "Оставьте место для нескольких строк и разрешите менять высоту. Уточните, кто увидит текст.",
  "Счётчик виден постоянно. Озвучивайте остаток только у границы, чтобы избежать повторов на каждом символе.",
  shot(
    field(
      "ds-comment",
      "Комментарий",
      '<textarea id="ds-comment" rows="4" maxlength="200" placeholder="Что входило в счёт?" aria-describedby="ds-c-tip"></textarea>',
      info("ds-c-tip", "Прочитают все участники группы. До 200 символов.")
    ) +
      '<div class="ds-split ds-help"><span role="status"></span><span data-count>0 / 200</span></div>'
  ),
  (root) => {
    const text = root.querySelector("textarea")
    text.oninput = () => {
      const left = text.maxLength - text.value.length
      root.querySelector("[data-count]").textContent =
        text.value.length + " / " + text.maxLength
      root.querySelector("[role=status]").textContent =
        left <= 10 ? "Осталось символов: " + left : ""
    }
  },
  "textarea"
)

add(
  "password-input",
  "Пароль",
  "lock-keyhole",
  "Скрытый ввод с возможностью проверить набранный текст.",
  "Для входа разрешайте автозаполнение и вставку. Оставьте пароль скрытым до явного действия.",
  "Опишите действие кнопки словами. При смене типа сохраните значение и не отправляйте форму.",
  shot(
    field(
      "ds-pw",
      "Пароль",
      '<input type="password" id="ds-pw" autocomplete="off" aria-describedby="ds-pw-tip" placeholder="Пример пароля">' +
        btn(
          symbols("eye", "eye-off"),
          "plain ds-icon-btn",
          'aria-label="Показать пароль"'
        ),
      info("ds-pw-tip", "Для примера используйте вымышленный пароль.")
    )
  ),
  (root) => {
    const button = root.querySelector("button"),
      field = root.querySelector("input")
    button.onclick = () => {
      const show = field.type === "password"
      field.type = show ? "text" : "password"
      button.toggleAttribute("data-swapped", show)
      button.setAttribute("aria-label", show ? "Скрыть пароль" : "Показать пароль")
    }
  }
)

add(
  "search-input",
  "Поиск",
  "search",
  "Мгновенно отбирает совпадающие имена в текущем списке.",
  "Поиск работает по части имени. При пустой выдаче оставьте введённый запрос и быстрое очищение.",
  "Число совпадений объявляет один регион со статусом. После очистки фокус остаётся в строке поиска.",
  card(
    field(
      "ds-q",
      "Участники",
      i("search") +
        '<input id="ds-q" type="search" placeholder="Поиск по имени">' +
        round("x", "Очистить поиск", "hidden", "plain")
    ) +
      list(
        people.map((name, n) => item(name, n === 0 ? "Создатель" : "Участник", face(n)))
      ) +
      note("Найдено 3 из 3")
  ),
  (root) => {
    const q = root.querySelector("input"),
      clear = root.querySelector("button"),
      rows = [...root.querySelectorAll(".ds-item")]
    q.oninput = () => {
      const term = q.value.trim().toLowerCase()
      clear.hidden = !q.value
      rows.forEach(
        (row) =>
          (row.hidden = !row
            .querySelector(".ds-title")
            .textContent.toLowerCase()
            .includes(term))
      )
      const count = rows.filter((row) => !row.hidden).length
      root.querySelector("[role=status]").textContent = count
        ? "Найдено " + count + " из " + rows.length
        : "Совпадений нет. Проверьте имя."
    }
    clear.onclick = () => {
      q.value = ""
      q.oninput()
      q.focus()
    }
  }
)

function initMoney(root) {
  const input = root.querySelector("input"),
    error = root.querySelector("[role=alert]")
  function validate(message = "") {
    error.hidden = !message
    error.textContent = message
    input.setAttribute("aria-invalid", String(!!message))
    input.setCustomValidity(message)
  }
  input.onfocus = () => {
    input.value = input.value.replace(/\s/g, "")
  }
  input.onbeforeinput = (event) => {
    if (event.inputType !== "insertText" || !/^\d$/.test(event.data) || event.isComposing)
      return
    const proposed =
      input.value.slice(0, input.selectionStart) +
      event.data +
      input.value.slice(input.selectionEnd)
    if (/^[0-9]*[,.]\d{3,}$/.test(proposed)) event.preventDefault()
  }
  input.oninput = () => {
    const raw = input.value.replace(/\s/g, "").replaceAll(".", ",")
    if (input.value !== raw) input.value = raw
    if (!/^\d*(,\d{0,2})?$/.test(raw))
      return validate(
        "Введите сумму цифрами и укажите не больше двух знаков после запятой."
      )
    validate()
  }
  input.onblur = () => {
    input.oninput()
    if (!input.validity.customError) {
      const [whole, part = ""] = input.value.split(",")
      const cents = Number(whole) * 100 + Number(part.padEnd(2, "0"))
      if (!cents) return validate("Введите сумму больше нуля.")
      if (cents > 1000000000)
        return validate("Для одной записи допустимо до 10 000 000 ₽.")
      input.value = (cents / 100).toLocaleString("ru-RU", {
        minimumFractionDigits: cents % 100 ? 2 : 0,
        maximumFractionDigits: 2,
      })
    }
  }
}

const moneyInput = (id, label, value, big = false, before = "") =>
  field(
    id,
    label,
    before +
      `<input class="ds-num${big ? " ds-big" : ""}" type="text" id="${id}" value="${value}" placeholder="0" inputmode="decimal" aria-describedby="${id}-tip ${id}-err"><span class="ds-unit" aria-hidden="true">₽</span>`,
    info(id + "-tip", "До 10 000 000 ₽, включая копейки.") + error(id + "-err")
  )
const moneyA11y =
  "Суффикс скрыт от скринридера, единица указана в подписи. Десятичная клавиатура дополняется проверкой формата и границ."

add(
  "money-input",
  "Поле суммы",
  "banknote",
  "Денежное значение для компактной формы или доли участника.",
  "Разрешите точку, запятую и вставку суммы с пробелами. Группируйте разряды при выходе из поля. Храните целое число копеек.",
  moneyA11y,
  shot(moneyInput("ds-sum", "Доля Пети, ₽", "1 000,50")),
  initMoney,
  "amount currency"
)

add(
  "expressive-money-input",
  "Крупное поле суммы",
  "wallet",
  "Главное число на первом шаге добавления расхода.",
  "Используйте одну крупную сумму на экране. Держите валюту рядом и проверьте видимость значения на узком телефоне.",
  moneyA11y,
  card(moneyInput("ds-total", "Сумма расхода, ₽", "6 000", true)),
  initMoney,
  "amount"
)

add(
  "input-group",
  "Группа ввода",
  "panel-right",
  "Значок, редактируемое значение и единица в общем контуре.",
  "Статичные элементы оставьте за пределами редактируемой части. В одной группе размещайте одно значение.",
  moneyA11y,
  shot(moneyInput("ds-taxi", "Стоимость такси, ₽", "1 500", false, i("car-front"))),
  initMoney
)

add(
  "date-input",
  "Дата по частям",
  "calendar-days",
  "День, месяц и год как три самостоятельных поля.",
  "Дайте образец порядка ввода. Проверяйте, что день существует в выбранном месяце, включая 29 февраля.",
  "Объедините поля через fieldset. Сохраните ручной переход между частями и озвучивайте одну ошибку для всей даты.",
  shot(
    `<fieldset aria-describedby="ds-date-error"><legend class="ds-title">Дата расхода</legend><div class="ds-date">${[
      "День",
      "Месяц",
      "Год",
    ]
      .map((unit, n) =>
        field(
          "ds-date-" + n,
          unit,
          `<input id="ds-date-${n}" type="text" inputmode="numeric" maxlength="${n === 2 ? 4 : 2}" value="${[12, "07", 2026][n]}">`
        )
      )
      .join("")}</div>${error("ds-date-error")}</fieldset>${note()}`
  ),
  (root) => {
    const inputs = [...root.querySelectorAll("input")]
    const error = root.querySelector("[role=alert]")
    const check = () => {
      const [d, m, y] = inputs.map((input) => Number(input.value))
      const date = new Date(y, m - 1, d)
      const ok =
        inputs.every((input) => /^\d+$/.test(input.value)) &&
        y >= 1000 &&
        date.getFullYear() === y &&
        date.getMonth() === m - 1 &&
        date.getDate() === d
      error.hidden = ok
      error.textContent = ok ? "" : "Укажите существующую дату и год из четырёх цифр."
      inputs.forEach((input) => input.setAttribute("aria-invalid", String(!ok)))
      root.querySelector("[role=status]").textContent = ok
        ? date.toLocaleDateString("ru-RU", { dateStyle: "long" })
        : ""
    }
    root.oninput = check
    check()
  }
)

add(
  "compact-date-input",
  "Компактная дата",
  "calendar",
  "Системный календарь для одной даты в короткой форме.",
  "Выберите этот вариант на телефоне. Храните календарный день без пересчёта часового пояса.",
  "Подпись доступна и при заполненном значении. Формат ввода и клавиши календаря определяет браузер.",
  shot(
    field("ds-day", "Дата расхода", '<input id="ds-day" type="date" value="2026-07-12">')
  )
)

add(
  "date-picker",
  "Календарь",
  "calendar-range",
  "Навигация по месяцам и выбор дня в открытой сетке.",
  "Применяйте для выбора даты в контексте соседних дней. Для одиночного поля достаточно системного календаря.",
  "Перемещайтесь стрелками по дням и неделям, нажмите Enter для выбора. Кнопка каждого дня содержит полную дату.",
  card(`<div class="ds-split">${round("chevron-left", "Предыдущий месяц")}<span class="ds-title" aria-live="polite"></span>${round("chevron-right", "Следующий месяц")}</div>
      <div class="ds-calendar" role="group" aria-label="Дни месяца"></div>${note()}`),
  (root) => {
    const grid = root.querySelector(".ds-calendar"),
      [prev, next] = root.querySelectorAll("button")
    let selected = new Date(2026, 6, 12),
      cursor = new Date(selected)
    const label = (date) => date.toLocaleDateString("ru-RU", { dateStyle: "long" })
    function render(focus = false) {
      const y = cursor.getFullYear(),
        m = cursor.getMonth(),
        first = new Date(y, m, 1)
      root.querySelector(".ds-title").textContent = first.toLocaleString("ru-RU", {
        month: "long",
        year: "numeric",
      })
      root.querySelector("[role=status]").textContent = "Выбрано " + label(selected)
      grid.innerHTML = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
        .map((day) => '<span aria-hidden="true">' + day + "</span>")
        .join("")
      for (let day = 1; day <= new Date(y, m + 1, 0).getDate(); day++) {
        const date = new Date(y, m, day),
          button = document.createElement("button")
        button.type = "button"
        button.textContent = day
        button.tabIndex = day === cursor.getDate() ? 0 : -1
        button.setAttribute("aria-pressed", String(+date === +selected))
        button.setAttribute("aria-label", label(date))
        if (day === 1) button.style.gridColumnStart = first.getDay() || 7
        button.onclick = () => {
          selected = cursor = date
          render(true)
        }
        button.onkeydown = (e) => {
          const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
          if (!delta) return
          e.preventDefault()
          cursor = new Date(y, m, day + delta)
          render(true)
        }
        grid.append(button)
        if (focus && button.tabIndex === 0) button.focus()
      }
    }
    prev.onclick = () => {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1)
      render()
    }
    next.onclick = () => {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
      render()
    }
    render()
  }
)

for (const compact of [false, true]) {
  add(
    compact ? "upload-input" : "upload",
    compact ? "Выбор файла" : "Загрузка файла",
    compact ? "file-plus" : "upload",
    compact
      ? "Компактная строка выбора файла внутри формы."
      : "Область для выбора или перетаскивания фотографии чека.",
    "Укажите форматы и ограничение до выбора. Сохраняйте возможность удалить вложение. В примере проверяем файл только в браузере.",
    "Вся видимая область связана с нативным выбором файла. Объявите имя или ошибку, после удаления верните фокус.",
    shot(`<label class="ds-file ${compact ? "ds-compact" : ""}">${iconAva("paperclip")}${grow(compact ? "Выбрать чек" : "Выберите или перетащите чек", "PNG или JPEG до 5 МБ")}${compact ? i("plus") : ""}
        <input type="file" accept="image/png,image/jpeg"></label>
        ${note("Файл останется на устройстве")}${btn("Удалить файл", "soft", "hidden")}`),
    (root) => {
      const field = root.querySelector("input"),
        remove = root.querySelector("button"),
        status = root.querySelector("[role=status]")
      field.onchange = () => {
        const file = field.files[0]
        const problem = !file
          ? ""
          : !["image/png", "image/jpeg"].includes(file.type)
            ? "Выберите PNG или JPEG."
            : file.size > 5e6
              ? "Файл больше 5 МБ. Выберите другой."
              : ""
        status.textContent =
          problem ||
          (file
            ? file.name + " · " + Math.ceil(file.size / 1000) + " КБ"
            : "Файл не выбран")
        status.classList.toggle("ds-error", !!problem)
        field.setAttribute("aria-invalid", String(!!problem))
        if (problem) field.value = ""
        remove.hidden = !field.value
      }
      remove.onclick = () => {
        field.value = ""
        field.onchange()
        field.focus()
      }
    }
  )
}
