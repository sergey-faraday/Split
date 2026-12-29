/**
 * Dialogs, the bottom sheet and the drawer.
 *
 * @module components/dialogs
 */
import { btn, entries, iconAva, item, list, note, shot, title } from "./kit.js"
import { section } from "./kit.js"

const add = section("Диалоги и панели")

function dialogDemo(
  id,
  label,
  heading,
  body,
  confirmation,
  result,
  variant = "",
  danger = false
) {
  return shot(`<div class="ds-row ds-center">${btn(label, danger ? "bad" : "", 'aria-haspopup="dialog"')}</div>${note()}
      <dialog class="ds-dialog ${variant}" aria-labelledby="ds-${id}-title" aria-describedby="ds-${id}-reason" ${danger ? 'role="alertdialog"' : ""}>
        <form class="ds-stack" method="dialog">
          <h3 class="ds-heading" id="ds-${id}-title">${heading}</h3>
          <div id="ds-${id}-reason" class="ds-stack">${body}</div>
          ${confirmation ? `<button class="ds-btn${danger ? " ds-btn-bad" : ""}" value="accepted" data-result="${result}">${confirmation}</button>` : ""}
          <button class="ds-btn ds-btn-soft" value="closed" autofocus>${confirmation ? "Отмена" : "Закрыть"}</button>
        </form>
      </dialog>`)
}

function openDialog(root) {
  const dialog = root.querySelector("dialog"),
    open = root.querySelector("button"),
    status = root.querySelector("[role=status]")
  const confirm = dialog.querySelector("[data-result]")
  let selected = dialog.querySelector("input:checked")
  open.onclick = () => {
    dialog.returnValue = ""
    if (selected) selected.checked = true
    dialog.showModal()
  }
  dialog.onclose = () => {
    if (confirm && dialog.returnValue === "accepted") {
      selected = dialog.querySelector("input:checked")
      status.textContent = confirm.dataset.result + (selected ? selected.value : "")
    }
    open.focus({ preventScroll: true })
  }
}
const modalA11y =
  "Нативный dialog удерживает фокус внутри. Escape и явное закрытие возвращают фокус на открывшую кнопку."

add(
  "modal",
  "Диалог",
  "app-window",
  "Небольшой блок, который требует внимания перед продолжением.",
  "Посвятите окно одной задаче и оставьте понятный способ закрытия. Сохраняйте данные основного экрана.",
  modalA11y,
  dialogDemo(
    "modal",
    "Проверить доли",
    "Ужин на двоих",
    entries([
      ["Оплатил Саша", "6 000 ₽"],
      ["Доля Саши", "3 000 ₽"],
      ["Доля Димы", "3 000 ₽"],
    ]),
    "",
    ""
  ),
  openDialog,
  "dialog"
)

add(
  "alert-dialog",
  "Подтверждение",
  "shield-alert",
  "Проверка последствий перед необратимым действием.",
  "Назовите объект и последствия. Основная кнопка повторяет глагол действия. У отмены есть отдельная кнопка.",
  "Начальный фокус на безопасном выходе. Укажите роль alertdialog, заголовок и связанное описание последствий.",
  dialogDemo(
    "confirm",
    "Отменить расход",
    "Отменить расход на такси?",
    "Уберём 1 500 ₽ из расчёта и пересчитаем доли. В истории останется запись об отмене.",
    "Отменить расход",
    "Расход на такси отменён в примере.",
    "",
    true
  ).replace("autofocus>Отмена", "autofocus>Оставить расход"),
  openDialog
)

add(
  "bottom-sheet",
  "Нижняя панель",
  "panel-bottom",
  "Выбор или короткое действие поверх мобильного экрана.",
  "Ставьте частые варианты ближе к нижнему краю. Учитывайте системные отступы устройства и внутреннюю прокрутку.",
  "Заголовок связан с панелью. Оставьте явное закрытие без жестов. При отмене сохраняйте предыдущий выбор.",
  dialogDemo(
    "sheet",
    "Выбрать категорию",
    "Категория расхода",
    `<fieldset aria-label="Категория расхода">${list(
      [
        ["utensils", "Еда"],
        ["train-front", "Транспорт"],
        ["bed", "Проживание"],
      ].map(([ic, name], n) =>
        item(
          name,
          "",
          iconAva(ic, "mint"),
          `<input class="ds-check" type="radio" name="ds-cat" value="${name}" ${!n ? "checked" : ""}>`,
          "label"
        )
      )
    )}</fieldset>`,
    "Выбрать",
    "Категория: ",
    "ds-dialog-bottom"
  ),
  openDialog,
  "drawer"
)

add(
  "drawer",
  "Боковая панель",
  "panel-right-open",
  "Подробности записи рядом с основным экраном.",
  "Открывайте здесь разбор конкретной строки. Сохраните исходный экран и положение списка после закрытия.",
  modalA11y,
  dialogDemo(
    "drawer",
    "Открыть разбор",
    "Дима",
    `${entries([
      ["Оплачено", "1 500 ₽"],
      ["Доля", "3 500 ₽"],
      ["Осталось вернуть", "2 000 ₽"],
    ])}<hr class="ds-rule">
      ${title("Из чего сложилась доля")}${entries([
        ["Ужин", "3 000 ₽"],
        ["Такси", "500 ₽"],
      ])}`,
    "",
    "",
    "ds-dialog-side"
  ),
  openDialog,
  "side sheet"
)
