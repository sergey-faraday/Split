/**
 * Progress bars, skeletons and spinners.
 *
 * @module components/progress
 */
import { bill, btn, card, list, note, shot, taxi, tickets, title } from "./kit.js"
import { section } from "./kit.js"

const add = section("Загрузка и прогресс")

add(
  "progress-bar",
  "Полоса прогресса",
  "chart-no-axes-column",
  "Пройденная часть процесса с известным числом шагов.",
  "Показывайте реальное число завершённых шагов. Если длительность неизвестна, выберите индикатор ожидания.",
  "Подпишите progress. Рядом сообщайте текущий шаг и общее число текстом.",
  card(`<div class="ds-split">${title("Новый расход")}<span role="status">1 из 3</span></div>
      <div class="ds-meter"><progress class="ds-progress" value="1" max="3" aria-label="Шаг добавления расхода"></progress><span aria-hidden="true" style="transform:translateX(-66.667%)"></span></div><p>1. Сумма</p>
      <div class="ds-split">${btn("Назад", "soft", "disabled")}${btn("Дальше")}</div>`),
  (root) => {
    const bar = root.querySelector("progress"),
      [back, next] = root.querySelectorAll("button")
    function show(value) {
      bar.value = value
      bar.nextElementSibling.style.transform =
        "translateX(" + (value / bar.max - 1) * 100 + "%)"
      root.querySelector("[role=status]").textContent = value + " из " + bar.max
      root.querySelector("p").textContent =
        value + ". " + ["Сумма", "Участники", "Проверка"][value - 1]
      back.disabled = value === 1
      next.textContent = value === bar.max ? "Сначала" : "Дальше"
    }
    next.onclick = () => show((bar.value % bar.max) + 1)
    back.onclick = () => show(bar.value - 1)
  }
)
const spinner = `<span class="ds-spinner ds-spin-lg" aria-hidden="true"></span>`
const skeletonRow = `<div class="ds-item" aria-hidden="true"><span class="ds-avatar ds-skeleton"></span><span class="ds-grow ds-stack ds-tight"><span class="ds-skeleton"></span><span class="ds-skeleton ds-skeleton-short"></span></span></div>`

function loadingDemo(root) {
  const loader = root.querySelector("[data-wait]"),
    content = root.querySelector("[data-content]")
  const button = root.querySelector("button"),
    status = root.querySelector("[role=status]")
  function set(loading) {
    loader.hidden = !loading
    content.hidden = loading
    status.textContent = loading ? loader.dataset.wait : content.dataset.content
    content.setAttribute("aria-busy", String(loading))
    button.textContent = loading ? "Показать результат" : "Повторить загрузку"
  }
  button.onclick = () => set(loader.hidden)
  set(true)
}

const loading = (loader, result, message, done) =>
  card(`<div data-wait="${message}" class="ds-stack ds-center">${loader}</div>
    <div data-content="${done}" hidden>${result}</div>${note(message)}${btn("Показать результат", "soft ds-btn-sm")}`)

add(
  "screen-loader",
  "Загрузка экрана",
  "loader",
  "Ожидание данных, без которых экран ещё нельзя показать.",
  "Укажите, что именно загружается. В продукте завершайте ожидание данными или сообщением о сбое.",
  "Блок с данными получает aria-busy. Изменение статуса объявляется один раз и остаётся понятным без анимации.",
  loading(
    spinner,
    `<div class="ds-hero">${title("Расходы группы")}<span class="ds-money ds-amount">13 500 ₽</span></div>`,
    "Загружаем группу…",
    "Группа загружена"
  ),
  loadingDemo
)

add(
  "skeleton",
  "Каркас загрузки",
  "rows-3",
  "Временная форма будущего списка до получения данных.",
  "Повторите высоту и ритм реальных строк. Сохраняйте положение соседних элементов при появлении данных.",
  "Скрывайте декоративные элементы от скринридера. Сообщайте о загрузке один раз для всего списка.",
  loading(
    `<div style="width:100%">${skeletonRow.repeat(3)}</div>`,
    list([bill, tickets, taxi]),
    "Загружаем расходы…",
    "Загружено 3 расхода"
  ),
  loadingDemo
)

add(
  "progress-spinner",
  "Индикатор ожидания",
  "loader-circle",
  "Короткое ожидание ответа прямо внутри кнопки.",
  "Ставьте индикатор рядом с действием в процессе. Сохраните ширину кнопки и защитите от повторной отправки.",
  "Пока идёт запрос, используйте aria-busy и aria-disabled. Объявляйте завершение отдельно от кнопки.",
  shot(
    `<button type="button" class="ds-btn"><span class="ds-spinner" aria-hidden="true" hidden></span><span>Сохранить</span></button>${note("Нажмите, чтобы проверить ожидание")}`
  ),
  (root) => {
    const button = root.querySelector("button"),
      [spinner, label] = button.children,
      status = root.querySelector("[role=status]")
    button.onclick = () => {
      if (button.hasAttribute("aria-busy")) return
      button.setAttribute("aria-busy", "true")
      button.setAttribute("aria-disabled", "true")
      spinner.hidden = false
      status.textContent = "Сохраняем изменения…"
      label.textContent = "Сохраняем"
      setTimeout(() => {
        button.removeAttribute("aria-busy")
        button.removeAttribute("aria-disabled")
        spinner.hidden = true
        label.textContent = "Сохранить"
        status.textContent = "Изменения сохранены"
      }, 1500)
    }
  },
  "loading spinner"
)
