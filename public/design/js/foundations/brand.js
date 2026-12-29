/**
 * The brand: mission, logo, colour, type, icons, pictures and patterns.
 *
 * @module foundations/brand
 */
import {
  asset,
  brand,
  btn,
  colorLabels,
  colorOpts,
  copyPair,
  dl,
  excerpt,
  groups,
  pair,
  select,
  slider,
  statement,
  title,
  words,
} from "./kit.js"
import { icon, iconPaths as IconPaths } from "../icons.js"
import { tokens as Tokens } from "../tokens.js"

const iconsShort =
  "receipt-text users plus arrow-right-left wallet pizza car house ticket plane coffee shopping-bag scale circle-check hand-coins circle-help history link copy share-2 settings trash-2 user-plus split".split(
    " "
  )

/** Russian words for the search of icons. */
export const tags = {
  деньг: "wallet banknote coins credit-card hand-coins circle-dollar-sign russian-ruble",
  участ: "users user user-round user-plus contact",
  люди: "users user-round users-round",
  ссыл: "link copy unlink share-2",
  поезд: "plane train-front car tickets train",
  питани: "utensils coffee pizza soup cake",
  еда: "pizza utensils cooking-pot salad",
  стрел: "arrow move chevron",
  счёт: "receipt receipt-text calculator scale",
  расход: "receipt-text calculator wallet",
  групп: "users users-round user-plus",
  машин: "car bus taxi",
  плюс: "plus circle-plus",
  провер: "check circle-check",
  календар: "calendar calendar-days",
  покуп: "shopping-cart shopping-bag",
  рубл: "russian-ruble banknote",
}

/** Names of icons, the useful ones first. */
export const iconList = [...new Set([...iconsShort, ...Object.keys(IconPaths)])].filter(
  (i) => IconPaths[i]
)
const types = [
  "Дисплей",
  "Заголовок",
  "Раздел",
  "Карточка",
  "Введение",
  "Текст",
  "Метка",
  "Подпись",
]
const colors = () =>
  `<div class="b-colors">${Object.entries(groups)
    .map(
      ([k, v], i) =>
        `<div><button type="button" class="b-swatch" style="background:${v}" data-clip="${v}" title="Скопировать ${v}" aria-label="Скопировать ${v}"></button><b>${colorLabels[i]}</b><button class="b-hex" data-clip="${v}">${v} ${icon("copy", 14)}</button>${excerpt("--" + k, "var(--" + k + ")")}</div>`
    )
    .join("")}</div>`

const typography =
  () => `<div class="b-sandbox"><div class="b-tester" role="textbox" aria-label="Образец надписи" contenteditable="plaintext-only" spellcheck="false">Общий счёт<br>13 500 ₽</div>
   <div class="b-inputs">${select("font", "Гарнитура", [
     ["display", "Onest"],
     ["font", "Inter"],
   ])}${slider("weight", "Вес", 100, 900, 850, 50)}${slider("size", "Кегль, px", 16, 120, 64)}</div></div>
   ${title("Текстовые стили")}<div class="b-types">${Object.entries(Tokens.type)
     .map(
       ([k, v], i) =>
         `<button data-clip="var(--${k})"><span style="font:var(--${k})">${types[i]}</span><code>${k}<br>${v.split(" var")[0]}</code></button>`
     )
     .join("")}</div>
   ${words([
     [
       "Числа",
       "В таблицах включаем табличные цифры. Сумму с валютой держим на одной строке.",
     ],
     [
       "Кириллица",
       "Проверяем буквы Ё, Щ и Й на верхней границе заголовка. Для рубля подключаем набор latin-ext.",
     ],
   ])}`
const flags = [
  ["ru", "Россия"],
  ["by", "Беларусь"],
  ["am", "Армения"],
  ["ge", "Грузия"],
  ["kz", "Казахстан"],
  ["kg", "Кыргызстан"],
  ["uz", "Узбекистан"],
  ["tr", "Турция"],
  ["rs", "Сербия"],
  ["th", "Таиланд"],
  ["ae", "ОАЭ"],
  ["vn", "Вьетнам"],
]

brand(
  "mission",
  "Миссия",
  "heart-handshake",
  "Помогаем друзьям делить расходы так, чтобы каждый мог проверить свою долю.",
  () =>
    statement("Больше времени<br>друг на друга.") +
    words([
      [
        "Сначала ответ",
        "Показываем, кто, кому и сколько должен. Сразу даём путь к расчёту.",
      ],
      [
        "Каждую сумму можно проверить",
        "От итога ведём к расходам, личным долям и сделанным переводам.",
      ],
      [
        "Никого не торопим",
        "Вместо давления даём нейтральную подсказку. Участники выбирают способ оплаты сами.",
      ],
    ]),
  "Прочитайте итог глазами каждого участника. Кто-то сегодня платил за всех, кто-то уже вернул свою часть, а кто-то впервые видит группу.",
  ["product/group", "Посмотреть группу"]
)

brand(
  "logo",
  "Логотип",
  "stamp",
  "Фирменная «С» с диагональным разрезом открывает слово «Сочтёмся». Перед названием знак не повторяем.",
  () =>
    asset("sochtemsya.svg", "Основной логотип", "lime", "word") +
    pair(
      asset("sochtemsya-inverse.svg", "Обратный", "ink", "word"),
      asset("sochtemsya-mark.svg", "Знак", "surface", "sign")
    ) +
    pair(
      asset("sochtemsya-icon.svg", "Иконка приложения", "lavender", "sign"),
      `<div class="b-guide"><div><img src="assets/sochtemsya.svg" alt="Пример охранного поля"></div><small>½ высоты знака с каждой стороны</small></div>`
    ) +
    words([
      [
        "Малый размер",
        "Минимальная ширина полного логотипа 104 px. Для фавикона и аватара используем отдельную «С» от 16 px.",
      ],
      [
        "Фон",
        "Основной логотип ставим на белый, лаймовый или светлый однотонный фон. Обратный вариант ставим на баклажановый.",
      ],
    ]),
  "Оставляйте свободное поле, сохраняйте исходные пропорции, угол разреза и положение точек. Все буквы в SVG переведены в кривые.",
  ["foundations/colour", "Цветовые пары"]
)

brand(
  "colour",
  "Цвет",
  "palette",
  "Лайм отмечает главное действие. Баклажан держит текст, иконки и контуры.",
  () =>
    `<div class="b-contrast"><div class="b-check"><b>Дима → Петя</b><strong>2 000 ₽</strong><span></span></div><div class="b-inputs">${select("foreground", "Текст", colorOpts)}${select("background", "Фон", [colorOpts[1], colorOpts[0], ...colorOpts.slice(2)])}</div></div>${title("Палитра")}${colors()}${copyPair()}`,
  "Проверьте контраст обычного текста от 4,5∶1. Результат и ошибку всегда подписываем словами. Нажмите на цвет для копирования HEX, на имя для CSS.",
  ["foundations/focus-states", "Состояния фокуса"]
)

brand(
  "typography",
  "Типографика",
  "type",
  "Onest для характера и крупных сумм. Inter для списков, форм и подробных расчётов. Измените текст в образце.",
  typography,
  "На одном экране один главный итог. Для длинных имён разрешаем перенос. Кегль текста полей на телефоне от 16 px. Нажмите на стиль, чтобы скопировать переменную.",
  ["foundations/markup", "Разметка"]
)

brand(
  "icons",
  "Иконки",
  "shapes",
  "Контурные иконки Lucide на сетке 24 × 24. Выберите знак, чтобы посмотреть исходник и скачать SVG.",
  () => `<div class="b-iconbox"><div class="b-selected"></div><div class="b-inputs"><label class="b-label">Название или тема<input type="search" data-control="query" placeholder="Например, еда или arrow"></label>${select(
    "isize",
    "Размер",
    [24, 16, 20, 32, 48].map((x) => [x, x + " px"])
  )}</div>
    <p class="caption" data-count aria-live="polite"></p><div class="b-icons"></div>${btn("load", "Ещё иконки", "plus")}</div>`,
  "Для кнопки без текста задайте доступное имя. Если рядом уже есть подпись, скройте сам SVG от скринридера. Использование графики описано в лицензии Lucide.",
  ["components/icon-button", "Кнопка с иконкой"]
)

brand(
  "photography",
  "Фотография",
  "camera",
  "Люди в движении, живая мимика, насыщенный цвет. Предметы показывают, что именно разделили друзья.",
  () =>
    asset("friends.webp", "Вместе в пути", "surface", "photo") +
    pair(
      asset("dinner.webp", "Общий ужин", "surface", "square"),
      `<div class="b-info"><h3>Сначала момент</h3><p>Берём кадры с уровня глаз или с места за столом. Сохраняем лица в центральной части кадра. В подписях называем действие.</p><p>Пример описания для скринридера</p><b>Друзья тянутся за кусочками пиццы.</b></div>`
    ),
  "Для карточек проверьте обрезку в квадратах и 4∶3. Текст ставьте на спокойном поле. Оба изображения созданы в ImageGen для макетов.",
  ["components/image-ratios", "Пропорции изображений"]
)

brand(
  "illustration",
  "Иллюстрации",
  "box",
  "Объёмные предметы помогают узнать сценарий раньше, чем прочитана подпись.",
  () =>
    pair(
      asset("tickets.webp", "Поездка", "lilac", "square"),
      asset("wallet.webp", "Все в расчёте", "pink", "square")
    ) +
    words([
      [
        "Форма",
        "Один предмет или пара. Скруглённые рёбра, фактурная поверхность и достаточно места вокруг.",
      ],
      [
        "Свет",
        "Тёплый рассеянный источник сверху слева. Предмет немного повёрнут и отбрасывает мягкую тень.",
      ],
      [
        "Контекст",
        "Билеты открывают путешествие. Кошелёк появляется, когда группа в расчёте.",
      ],
    ]),
  "Иллюстрации для макетов созданы в ImageGen. Передавайте статус отдельной строкой текста, чтобы смысл сохранялся без картинки.",
  ["patterns/empty-state-pattern", "Пустое состояние"]
)

brand(
  "tapestries",
  "Узоры",
  "grid-2x2",
  "Встречные дуги и две короткие линии продолжают движение разреза в знаке.",
  () =>
    `<div class="b-sandbox"><div class="b-weave"></div>${slider("repeat", "Размер рисунка, px", 180, 1200, 600, 20)}</div><div class="actions">${dl("assets/pattern.svg", "Узор SVG")}${dl("assets/wallpaper.svg", "Заставка SVG")}</div>`,
  "Используйте узор на обложке поездки, в постерах и заставках. Для таблиц, сумм и другого плотного текста оставьте ровный фон.",
  ["foundations/promo-assets", "Промоматериалы"]
)

brand(
  "flags",
  "Флаги",
  "flag",
  "География поездки. Название страны всегда остаётся рядом с флагом.",
  () =>
    `<div class="b-flags">${flags.map(([k, v]) => `<a href="assets/${k}.svg" download="${k}.svg"><img src="assets/${k}.svg" alt="">${v}${icon("download", 16)}</a>`).join("")}</div>`,
  "Набор из 12 направлений в пропорциях 4∶3 взят из flag-icons. Страна поездки не меняет язык интерфейса и валюту учёта. В Минске суммы также в рублях РФ.",
  ["product/groups", "Выбор группы"]
)

brand(
  "cards",
  "Карточки групп",
  "panels-top-left",
  "У каждой поездки своя обложка. В списке групп отличаем общий расход от личного остатка.",
  () =>
    `<div class="b-cards">${[
      ["plane", "Минск", "13 500 ₽", "К возврату 2 000 ₽", "lime"],
      ["tent-tree", "На даче", "5 250 ₽", "Все в расчёте", "lilac"],
      ["waves", "Море", "21 000 ₽", "К получению 800 ₽", "pink"],
    ]
      .map(
        ([i, g, sum, s, bg]) =>
          `<div style="background:var(--${bg})">${icon(i, 34)}<h3>${g}</h3><small>Всего расходов</small><b>${sum}</b><span>${s}</span></div>`
      )
      .join("")}</div>`,
  "Словами обозначайте, кому вернуть деньги и кому их должны. На обложке оставьте один символ поездки. Дайте всей области карточки одну цель перехода.",
  ["components/card", "Карточка в интерфейсе"]
)

brand(
  "promo-assets",
  "Промоматериалы",
  "image",
  "Бренд-лист, обложка для ссылки, наклейка и короткий ролик про общий расчёт.",
  () =>
    asset("brand-board.svg", "Бренд-лист", "surface", "natural") +
    asset("cover.svg", "Обложка 1200 × 630", "lime", "natural") +
    pair(
      asset("sticker.svg", "Стикер", "surface", "sign"),
      `<figure class="b-asset"><video controls muted playsinline preload="metadata" src="assets/settlement.mp4" aria-label="Расчёт группы из трёх человек"></video>${dl("assets/settlement.mp4", "Расчёт · MP4")}</figure>`
    ),
  "Для публикаций берите вымышленные данные. Суммы из чужой группы и действующие ссылки-приглашения оставляйте внутри приложения.",
  ["resources/partnership-guidelines", "Совместные материалы"]
)
