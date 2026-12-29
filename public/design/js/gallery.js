/**
 * The first page: works of the brand, their full-screen view and the visual index.
 *
 * @module gallery
 */
import { control, footer, image, light, logo, mark, path } from "./parts.js"
import { icon } from "./icons.js"
import { tokens as Tokens } from "./tokens.js"

const arts = [
  [
    "poster",
    "Один чек на всех",
    "foundations/promo-assets",
    "Постер для общего ужина",
    `${logo()}<b>ОДИН ЧЕК<br>НА ВСЕХ</b><span class="dinner">${image("tile/dinner")}</span><span class="seal">÷3</span>`,
  ],
  [
    "tickets",
    "Билеты на двоих",
    "foundations/illustration",
    "3D-иллюстрация для поездок",
    image("tile/tickets"),
    "tickets.webp",
  ],
  [
    "friends",
    "Вместе в пути",
    "foundations/photography",
    "Кампания о путешествиях",
    image("tile/friends") + logo(true),
    "friends.webp",
  ],
  [
    "orbit",
    "Знак в движении",
    "foundations/motion-system",
    "Две части одной буквы",
    `<div><img class="mark" src="assets/mark-lime.svg" alt=""></div>`,
  ],
  [
    "phone",
    "Кто кому",
    "product/group",
    "Интерактивный прототип группы",
    `<div class="miniapp"><div class="mininav">${icon("arrow-left")}<span>Минск</span>${icon("ellipsis")}</div><div class="mini-ticket">Общие расходы<b>13 500 ₽</b>${icon("plane")}</div><strong>Кто кому</strong><div class="mininav"><span>Дима → Петя</span>2 000 ₽</div><i>Отметить перевод</i></div>`,
  ],
  [
    "wallet",
    "Всё сошлось",
    "foundations/illustration",
    "Иллюстрация для финала расчёта",
    image("tile/wallet"),
    "wallet.webp",
  ],
  [
    "type",
    "Сильный голос",
    "foundations/typography",
    "Onest · 900",
    `<b>Аа Ёё<br>₽ ⅓ %<br>1234</b>`,
  ],
  [
    "ribbon",
    "Встречное движение",
    "foundations/tapestries",
    "Бесшовный узор",
    image("pattern", "svg"),
    "pattern.svg",
  ],
  [
    "talk",
    "Поговорим о деньгах",
    "foundations/tone-of-voice",
    "Голос бренда",
    `<span>Я за ужин!</span><span>А я за такси</span><span>Сочтёмся? ${icon("heart", 20)}</span>`,
  ],
  [
    "poster2",
    "Точка встречи",
    "foundations/logo",
    "Основной логотип",
    logo(true),
    "sochtemsya-inverse.svg",
  ],
  [
    "sticker",
    "Делимся знаком",
    "resources/stickers",
    "Стикер для чатов",
    image("sticker", "svg"),
    "sticker.svg",
  ],
  [
    "palette",
    "Цвет компании",
    "foundations/colour",
    "Палитра бренда",
    Object.keys(Tokens.color)
      .filter((x) => ["lime", "ink", "pink", "lilac", "orange"].includes(x))
      .map((x) => `<i style="background:var(--${x})"></i>`)
      .join(""),
  ],
]
const visual = (a) => `<div class="art art-${a[0]}">${a[4]}</div>`
/** The poster is the largest picture of the first screen: the rest gives way to it. */
const thumb = (n) =>
  `<button type="button" class="tile" data-art="${n}" aria-label="${arts[n][1]}">${visual(arts[n]).replaceAll('<img class="art-image"', `<img class="art-image" ${n ? 'loading="lazy"' : 'fetchpriority="high"'}`)}<span class="expand">${icon("expand", 19)}</span></button>`

/** The first page. */
export function gallery() {
  return `<h1 class="visually-hidden">Сочтёмся. Дизайн-система</h1><section class="gallery" aria-label="Вдохновение">
      ${[
        [1, 3, 6, 10],
        [0, 5, 9, 11],
        [2, 4, 7, 8],
      ]
        .map((col) => `<div class="column">${col.map(thumb).join("")}</div>`)
        .join("")}
    </section>${footer()}`
}

/** Number of the work that is open in full screen. */
export let work = 0

/** Opens a work in full screen or changes the open one. */
export function showArt(n) {
  work = (n + arts.length) % arts.length
  const a = arts[work]
  // Share one stage and keep the navigation buttons mounted across changes.
  if (!light.firstElementChild) {
    light.innerHTML = `<div class="lb-top">${path("", logo())}<div class="lb-count"></div>${control("x", "Закрыть", "close")}</div>
        <div class="lb-main">${control("arrow-left", "Предыдущая работа", "prev")}
          <div class="lb-in">${arts.map((entry) => `<div class="lb-frame" aria-hidden="true">${visual(entry).replace("assets/tile/", "assets/")}</div>`).join("")}</div>
          ${control("arrow-right", "Следующая работа", "next")}</div>
        <div class="lb-info"><div role="status" aria-atomic="true"><strong></strong><p></p></div><div class="actions">
          <a class="round" aria-label="Скачать файл" download>${icon("download", 20)}</a>
          <a class="pill primary"><span></span>${icon("arrow-up-right", 18)}</a>
        </div></div>`
  }
  const find = (selector) => light.querySelector(selector),
    download = find("[download]"),
    next = find(".lb-info .pill")
  find(".lb-count").textContent = `${work + 1} / ${arts.length}`
  light
    .querySelectorAll(".lb-frame")
    .forEach((el, i) => el.setAttribute("aria-hidden", String(i !== work)))
  find(".lb-info strong").textContent = a[1]
  find(".lb-info p").textContent = a[3]
  next.href = "#/" + a[2]
  next.firstElementChild.textContent = a[2].startsWith("product")
    ? "Открыть экран"
    : "К правилам"
  if (!a[5] && document.activeElement === download) next.focus({ preventScroll: true })
  download.hidden = !a[5]
  if (a[5]) {
    download.download = a[5]
    download.setAttribute("href", "assets/" + a[5])
  } else download.removeAttribute("href")
  if (!light.open) {
    light.showModal()
    find('[data-nav="close"]').focus({ preventScroll: true })
  }
}
light.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault()
    showArt(work + (e.key === "ArrowRight" ? 1 : -1))
  }
})

/** The visual index of the brand. */
export function direction() {
  const rows = [
    ["Логотип", "logo", 9],
    ["Цвет", "colour", 11],
    ["Типографика", "typography", 6],
    ["Фотографии", "photography", 2],
    ["Иллюстрации", "illustration", 1],
    ["Движение", "motion-system", 3],
    [
      "Иконки",
      "icons",
      `<div class="art art-icons">${["users", "plane", "pizza", "car", "house", "coffee", "camera", "ticket", "gift"].map((x) => icon(x)).join("")}</div>`,
    ],
    ["Узоры", "tapestries", 7],
    ["Голос бренда", "tone-of-voice", 8],
    [
      "Карточки",
      "cards",
      `<div class="art art-credit"><div>${mark}<b>Минск</b><span>13 500 ₽</span></div></div>`,
    ],
    [
      "Флаги",
      "flags",
      `<div class="art art-flags">${["ru", "by", "am"].map((code) => image(code, "svg")).join("")}</div>`,
    ],
    ["Экраны", "product", 4],
  ]
  return `<section class="direction"><div class="dir-heading"><h1>Бренд</h1>${path("resources/downloads", "Скачать материалы" + icon("download", 18), "pill secondary")}</div>
      <div class="dir-grid">${rows.map(([t, k, n]) => path(k === "product" ? k : "foundations/" + k, `<div class="dir-thumb">${typeof n === "number" ? visual(arts[n]) : n}</div><div class="dir-label">${t}${icon("arrow-up-right", 23)}</div>`, "dir-item")).join("")}</div>
    </section>${footer()}`
}
