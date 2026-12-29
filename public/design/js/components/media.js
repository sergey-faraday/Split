/**
 * Cards, the carousel and proportions of pictures.
 *
 * @module components/media
 */
import { faces, h, i, picture, round, segments, shot } from "./kit.js"
import { section } from "./kit.js"

const add = section("Карточки и медиа")

add(
  "card",
  "Карточка",
  "square",
  "Самостоятельный блок с одним результатом и переходом к деталям.",
  "Соберите вместе связанные данные. Для всей карточки предусмотрите один маршрут к подробностям.",
  "Оставьте понятный заголовок и одну явную ссылку. Сохраняйте контраст на цветной подложке.",
  shot(`<article class="ds-hero"><div class="ds-split" style="width:100%">${h("Минск")}${faces}</div>
      <div class="ds-stack ds-tight"><span>Расходы группы</span><span class="ds-money ds-amount">13 500 ₽</span></div>
      <a class="ds-btn ds-btn-dark" href="#/components/table">Открыть расчёт ${i("arrow-right")}</a></article>`)
)

add(
  "promo-card",
  "Промокарточка",
  "image-plus",
  "Фотография, короткая мысль и один следующий шаг.",
  "Для приглашения в новый сценарий сочетайте фото реальной ситуации с одним конкретным действием. Держите текст вне фотографии.",
  "Декоративной фотографии достаточно пустого alt. Важное сообщение и действие доступны также при отключённых изображениях.",
  shot(`<article class="ds-promo"><div class="ds-crop">${picture("friends", "")}</div><div class="ds-stack" style="padding:24px">
      ${h("В поездку вместе")}<p>Заведите группу, чтобы делить чеки и билеты по пути.</p>
      <a class="ds-btn" href="#/components/field">Выбрать название ${i("arrow-right")}</a></div></article>`)
)

const slides = [
  ["tickets", "Билеты", "Петя заплатил 6 000 ₽"],
  ["dinner", "Ужин", "Саша заплатил 6 000 ₽"],
  ["wallet", "Такси", "Дима заплатил 1 500 ₽"],
]

add(
  "carousel-cards",
  "Карусель карточек",
  "gallery-horizontal",
  "Последовательность равноправных карточек в одном блоке.",
  "Используйте для обзора. Ключевые данные расчёта оставляйте в таблице или списке, где их видно одновременно.",
  "Листайте кнопками или стрелками клавиатуры. Home и End открывают первую и последнюю карточку. Счётчик сообщает текущую позицию.",
  shot(`<section class="ds-stack" aria-label="Обзор расходов" aria-roledescription="Карусель">
      <div class="ds-deck">${slides.map(([file, heading, text], n) => `<article class="ds-promo" aria-hidden="${n !== 0}" data-side="${n === 2 ? "left" : "right"}">${picture(file, "")}<div class="ds-stack ds-tight" style="padding:24px">${h(heading)}<p>${text}</p></div></article>`).join("")}</div>
      <div class="ds-split ds-carousel-controls">${round("arrow-left", "Предыдущий расход")}<span role="status">1 из 3 · Билеты</span>${round("arrow-right", "Следующий расход")}</div></section>`),
  (root) => {
    const rows = [...root.querySelectorAll("article")]
    let index = 0
    function show(next) {
      index = (next + rows.length) % rows.length
      rows.forEach((row, k) => {
        row.setAttribute("aria-hidden", String(k !== index))
        row.dataset.side = k === (index + 1) % rows.length ? "right" : "left"
      })
      root.querySelector("[role=status]").textContent =
        index +
        1 +
        " из " +
        rows.length +
        " · " +
        rows[index].querySelector("h3").textContent
    }
    root
      .querySelectorAll("button")
      .forEach((button, n) => (button.onclick = () => show(index + (n ? 1 : -1))))
    root.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      const next = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        Home: 0,
        End: rows.length - 1,
      }[e.key]
      if (typeof next === "number") {
        e.preventDefault()
        show(next)
      }
    }
  }
)

add(
  "image-ratios",
  "Пропорции фото",
  "crop",
  "Один кадр в широком, квадратном и вертикальном форматах.",
  "Сохраняйте важные лица и предметы в зоне, которая остаётся видимой при смене формата. Проверьте кадрирование на телефоне.",
  "Дайте содержательному изображению краткое описание. Текст поверх фото требует отдельной проверки контраста.",
  shot(`<div class="ds-stack ds-center">${segments("ds-ratio", ["16:9", "1:1", "4:5"], "Пропорции фото")}
      <figure class="ds-ratio" style="aspect-ratio:16/9">${picture("dinner", "Друзья ужинают за общим столом")}</figure></div>`),
  (root) => {
    root.onchange = (e) =>
      (root.querySelector("figure").style.aspectRatio = ["16/9", "1", "4/5"][
        e.target.value
      ])
  }
)
