/**
 * Alerts, prompts, the snackbar and the empty state.
 *
 * @module components/messages
 */
import {
  action,
  ava,
  btn,
  card,
  grow,
  h,
  help,
  i,
  link,
  money,
  round,
  shot,
  title,
} from "./kit.js"
import { disclosure } from "./choice.js"
import { section } from "./kit.js"

const add = section("Сообщения")

const prompt = (
  tone,
  icon,
  heading,
  text,
  action = ""
) => `<div class="ds-alert ds-tone-${tone}">${i(icon)}
    <div class="ds-grow">${title(heading)}<p>${text}</p>${action}</div></div>`

add(
  "alert",
  "Сообщение",
  "triangle-alert",
  "Постоянное предупреждение или ошибка рядом с затронутыми данными.",
  "Опишите, что произошло, сохранены ли изменения и что можно сделать сейчас. Не скрывайте сообщение автоматически.",
  "Для срочной динамической ошибки используйте роль alert, для обновления статуса роль status. Смысл передайте текстом.",
  shot(
    prompt(
      "caution",
      "triangle-alert",
      "Сумма больше долга",
      "Вы указали 2 500 ₽. Долг составляет 2 000 ₽. После отметки Петя будет должен Диме 500 ₽."
    ) +
      prompt(
        "error",
        "circle-alert",
        "Сохранение не подтверждено",
        "Проверьте историю перед повторной попыткой."
      )
  ),
  null,
  "warning error"
)

add(
  "critical-banner",
  "Критическое уведомление",
  "octagon-alert",
  "Общая проблема сервиса над содержимым страницы.",
  "Сообщайте здесь только об ограничениях, которые касаются всего экрана. Снимайте баннер при восстановлении работы.",
  "Объявляйте изменение состояния один раз. При повторной проверке сохраняйте видимое подтверждение результата.",
  `<div class="ds-stack"><div class="ds-alert ds-banner ds-tone-error" role="status">${i("wifi-off")}${grow("Нет связи", "Сохранение временно недоступно.")}</div>
      <div class="ds-row ds-center">${btn("Восстановить связь в примере", "dark ds-btn-sm")}</div></div>`,
  (root) => {
    const banner = root.querySelector("[role=status]"),
      button = root.querySelector("button")
    let online = false
    button.onclick = () => {
      online = !online
      banner.classList.toggle("ds-tone-error", !online)
      banner.classList.toggle("ds-tone-success", online)
      banner.querySelector("svg").style.display = online ? "none" : ""
      banner.querySelector(".ds-title").textContent = online
        ? "Связь восстановлена"
        : "Нет связи"
      banner.querySelector(".ds-help").textContent = online
        ? "Сохранение снова доступно."
        : "Сохранение временно недоступно."
      button.textContent = online
        ? "Отключить связь в примере"
        : "Восстановить связь в примере"
    }
  }
)

add(
  "info-prompt",
  "Пояснение",
  "info",
  "Полезный контекст для текущего решения.",
  "Ограничьтесь парой предложений. Ставьте пояснение до действия, последствия которого нужно понимать.",
  "Обычному пояснению достаточно текста. Если оно относится к полю, укажите его в aria-describedby.",
  shot(
    prompt(
      "info",
      "info",
      "Как работает отметка",
      "Сначала верните деньги самостоятельно. «Сочтёмся» только запишет перевод и пересчитает балансы."
    )
  )
)

add(
  "inline-prompt",
  "Подсказка в тексте",
  "message-circle",
  "Короткое пояснение прямо под значением.",
  "Используйте, когда нужно пояснить одно число или термин. Покажите главную мысль сразу и оставьте ссылку на детали.",
  "Расположите пояснение сразу после связанного значения. Текст доступен без наведения и нажатий.",
  card(`<div class="ds-split">${title("Расходы группы")}${money("13 500")}</div>
      <div class="ds-row" style="align-items:start">${i("info", 19)}<div class="ds-grow">${help("Возвраты долгов меняют балансы, сумма расходов остаётся прежней.")}</div></div>`)
)

add(
  "action-prompt",
  "Предложение действия",
  "circle-arrow-right",
  "Событие, которое требует внимания и одного решения.",
  "Дайте причину и предложите следующий шаг. Выносите подтверждение изменений в отдельное окно.",
  "Кнопка или ссылка должна описывать действие вне контекста, например «Проверить расчёт».",
  shot(
    prompt(
      "caution",
      "refresh-cw",
      "Расчёт изменился",
      "Петя добавил билеты. Проверьте новые суммы перед возвратом.",
      `<div style="margin-top:10px"><a href="#/components/table" class="ds-btn ds-btn-dark ds-btn-sm">Проверить расчёт</a></div>`
    )
  )
)

add(
  "nudge",
  "Совет",
  "lightbulb",
  "Ненавязчивая подсказка, которую можно убрать.",
  "Советуйте только то, что полезно в текущем контексте. Дайте человеку возможность продолжить без ответа.",
  "Кнопка закрытия называет сам совет. После закрытия направляйте фокус к ближайшему доступному действию.",
  card(`${h("Билеты")}<div class="ds-alert ds-tone-info">${i("lightbulb")}<div class="ds-grow">${title("У каждого своя цена?")}<p>Выберите «Вручную», чтобы указать точные доли.</p></div>${round("x", "Скрыть совет", "", "plain")}</div>
      <div>${action("Показать совет", "hidden")}</div>${link("К выбору режима", "segmented-control")}`),
  (root) => {
    const [hide, show] = root.querySelectorAll("button")
    const advice = root.querySelector(".ds-alert")
    hide.onclick = () => {
      advice.hidden = true
      show.hidden = false
      show.focus()
    }
    show.onclick = () => {
      advice.hidden = false
      show.hidden = true
      hide.focus()
    }
  }
)

add(
  "popover",
  "Всплывающее пояснение",
  "message-square-text",
  "Контекстная справка по явному нажатию.",
  "Поясняйте дополнительный термин рядом с источником. Ошибки и важные условия показывайте постоянно.",
  "Поддержите клавиатуру, касание и закрытие по Escape. Передайте открытое состояние через aria-expanded.",
  shot(
    card(
      `<div class="ds-split"><div class="ds-row">${title("Баланс Пети")}${round("circle-help", "Как считается баланс", 'aria-expanded="false" aria-controls="ds-tip"', "plain")}</div>${money("+2 000")}</div>`
    ) +
      `<div class="ds-bubble" id="ds-tip" inert data-panel>Петя заплатил 6 000 ₽. Его доля 4 000 ₽. Разницу в 2 000 ₽ ему должны вернуть.</div>`
  ),
  disclosure,
  "tooltip"
)

add(
  "snackbar",
  "Короткое уведомление",
  "message-square",
  "Обратная связь о завершённом действии с возможностью отмены.",
  "Сообщайте результат одной фразой. При наличии действия оставьте сообщение видимым до ответа.",
  "Объявляйте результат в постоянном регионе status. После отмены верните фокус к исходной кнопке.",
  shot(
    card(
      `<div class="ds-split">${grow("Минск", "Избранное")}${btn("Убрать", "soft ds-btn-sm")}</div>`
    ) +
      `<div class="ds-snackbar" inert><span aria-hidden="true">Минск убран из избранного</span>${action("Отменить")}</div>
      <span class="ds-sr" role="status"></span>`
  ),
  (root) => {
    const [remove, undo] = root.querySelectorAll("button"),
      bar = root.querySelector(".ds-snackbar")
    function set(removed) {
      bar.toggleAttribute("inert", !removed)
      remove.disabled = removed
      root.querySelector(".ds-help").textContent = removed ? "Все группы" : "Избранное"
      root.querySelector("[role=status]").textContent = removed
        ? bar.firstElementChild.textContent
        : ""
      ;(removed ? undo : remove).focus()
    }
    remove.onclick = () => set(true)
    undo.onclick = () => set(false)
  },
  "toast sonner"
)

add(
  "empty",
  "Пустое состояние",
  "inbox",
  "Что можно сделать, пока раздел пуст.",
  "Уточните причину и предложите один шаг. Разделяйте отсутствие данных, загрузку и ошибку запроса.",
  "Начните с заголовка, затем дайте пояснение и действие. Декоративный знак скрыт от скринридера.",
  card(
    `${ava(i("receipt", 32), "ds-avatar-lg ds-avatar-lime")}${h("Пока нет расходов")}<p>Запишите первый общий счёт, и здесь появятся доли участников.</p>
      <a class="ds-btn" href="#/components/expressive-money-input">${i("plus")}Указать сумму</a>`,
    "ds-center"
  ),
  "",
  "empty state"
)
