/**
 * The case study: how the product was made, in five stages.
 *
 * @module case
 */
import { icon } from "../icons.js"
import { title, words } from "../foundations/kit.js"
import { facts, items, shots, text, views } from "./kit.js"
import "./stages.js"

export { items }

/** The first page of the case: the task, the stages, the numbers and the tools. */
export const overview = () =>
  `<div class="brand-guide c-case">
    ${text("«Сочтёмся» это сервис для общих расходов: друзья записывают, кто и за что заплатил, а он показывает, кто кому сколько должен и почему. Я сделал его как тестовое задание вместе с ИИ-агентами. Ниже весь путь: от двух страниц текста до проверенного кода.")}
    <ol class="c-stages">${items
      .map(
        ({ id, title, description }, i) =>
          `<li><a href="#/case/${id}"><b aria-hidden="true">${i + 1}</b><span><strong>${title.replace(/^Этап \d\. /, "")}</strong><small>${description}</small></span>${icon("arrow-right", 22)}</a></li>`
      )
      .join("")}</ol>
    ${title("Один экран, три состояния")}
    ${shots([
      ["sketch-b", "Черновик", "Черновик обзора группы без цвета"],
      ["prototype", "Прототип", "Прототип обзора группы на дизайн-системе"],
      ["product-phone", "Сервис", "Обзор группы в готовом сервисе"],
    ])}
    ${title("В числах")}
    ${facts([
      ["156", "требований в разборе задания"],
      ["66", "компонентов в дизайн-системе"],
      ["493", "автоматические проверки: код, база, браузер"],
      ["5", "внешних проверок: четыре аудита и аудит тестов"],
    ])}
    ${title("Кто что делал")}
    ${words([
      [
        "Я",
        "Ставил задачи, дал заготовку дизайн-системы, решал спорные вопросы, выбирал стек и компоновку, принимал или возвращал каждый этап.",
      ],
      [
        "Claude Code",
        "Разбирал задание, исследовал варианты, рисовал черновики, писал код и тесты.",
      ],
      [
        "Codex",
        "Сгенерировал изображения для бренда и проверял код как независимый аудитор.",
      ],
    ])}
  </div>`

/** Shows the page of one stage. */
export function mount(el, id) {
  el.innerHTML = `<div class="brand-guide c-case">${views.get(id)()}</div>`
}
