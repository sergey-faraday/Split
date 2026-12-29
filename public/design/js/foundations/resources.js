/**
 * Materials to download, the map of the prototype and the checklist of the scenario.
 *
 * @module foundations/resources
 */
import { a, asset, btn, dl, kit, links, pair, title, words } from "./kit.js"
import { icon } from "../icons.js"

const { safe } = window

const inventory = [
  ["Сумма", "group", "13 500 ₽ с группировкой разрядов"],
  ["Поле суммы", "expense", "Проверьте ввод 1 250,30"],
  ["Строка баланса", "balances", "Получатель, отправитель или ноль"],
  ["Таблица расчёта", "desktop", "Вклад, доля и итог"],
  ["Разбор участника", "balances", "Откройте строку Димы"],
  ["Почему переводов столько", "balances", "Откуда одна рекомендация"],
  ["Карточка перевода", "group", "Дима → Петя · 2 000 ₽"],
  ["Подтверждение", "transfer", "Своя сумма или рекомендация"],
  ["Строка расхода", "history", "Ужин, билеты и такси"],
  ["Запись истории", "history", "Раскройте операцию"],
  ["Редактор долей", "split", "Поровну или вручную"],
  ["Выбор участников", "expense", "Плательщик может не делить расход"],
  ["Категории", "categories", "Переводы исключены"],
  ["Пустое состояние", "empty", "До первой операции и после расчёта"],
  ["Ссылка-приглашение", "members", "Срок и оставшиеся вступления"],
]

const files = [
  [
    "Токены и шрифты",
    [
      ["css/tokens.css", "Переменные CSS"],
      ["tokens.json", "Токены JSON"],
      ["css/fonts.css", "Объявления шрифтов"],
      ["fonts/onest-cyrillic-wght-normal.woff2", "Onest · кириллица"],
      ["fonts/onest-latin-wght-normal.woff2", "Onest · латиница"],
      ["fonts/inter-cyrillic-wght-normal.woff2", "Inter · кириллица"],
      ["fonts/inter-latin-wght-normal.woff2", "Inter · латиница"],
    ],
  ],
  [
    "Логотип и графика",
    [
      ["assets/sochtemsya.svg", "Основной логотип"],
      ["assets/sochtemsya-inverse.svg", "Обратный логотип"],
      ["assets/sochtemsya-mark.svg", "Знак"],
      ["assets/mark-lime.svg", "Знак на тёмном фоне"],
      ["assets/sochtemsya-icon.svg", "Иконка"],
      ["assets/sticker.svg", "Стикер"],
      ["assets/pattern.svg", "Узор"],
      ["assets/cover.svg", "Обложка"],
      ["assets/brand-board.svg", "Бренд-лист SVG"],
      ["assets/wallpaper.svg", "Заставка"],
    ],
  ],
  [
    "Фотографии и иллюстрации",
    ["friends", "dinner", "wallet", "tickets"]
      .map((k, i) => [
        "assets/" + k + ".webp",
        ["В дороге", "За ужином", "Кошелёк", "Билеты"][i],
      ])
      .concat([["assets/settlement.mp4", "Видеодемо"]]),
  ],
  [
    "Для разработки",
    [
      "css/components.css",
      "css/patterns.css",
      "css/select.css",
      "css/motion.css",
      "runtime/shared.js",
      "runtime/select.js",
      "runtime/patterns.js",
    ].map((f) => [f, f.split("/").pop()]),
  ],
  [
    "Лицензии",
    ["inter", "onest", "lucide", "flag-icons"].map((f) => ["licenses/" + f + ".txt", f]),
  ],
]

kit(
  "downloads",
  "Скачать материалы",
  "download",
  "Логотипы, шрифты, токены, иллюстрации и исходный код.",
  () =>
    `<div class="b-links">${a("foundations/icons", "Подобрать иконку")}${a("foundations/flags", "Выбрать флаг")}</div>` +
    files
      .map(
        ([g, list]) =>
          title(g) +
          `<div class="b-files">${list.map(([f, n]) => dl(f, n)).join("")}</div>`
      )
      .join(""),
  "Весь набор лежит в репозитории, в папке public/design. Чтобы использовать его на другом сайте, скопируйте папку целиком: стили ищут шрифты и картинки рядом с собой.",
  ["resources/install", "Установка"]
)

kit(
  "elements",
  "Элементы приложения",
  "workflow",
  "15 элементов из брифа. Каждая строка ведёт к экрану, где можно проверить поведение.",
  () =>
    `<div class="b-map">${inventory.map(([name, key, hint], i) => `<a href="#/product/${key}"><small>${String(i + 1).padStart(2, "0")}</small><div><b>${name}</b><span>${hint}</span></div>${icon("arrow-up-right", 18)}</a>`).join("")}</div>`,
  "В демо данные общие для экранов. Чтобы вернуться к исходному примеру, нажмите «Сбросить демо» над макетом.",
  ["product/group", "Открыть Минск"]
)

kit(
  "roles",
  "Роли и доступ",
  "users",
  "По одной поездке можно проверить три точки зрения. Поменяйте профиль через аватар в демо.",
  () =>
    words([
      [
        "Участник",
        "Видит группу, расходы и действующую ссылку. Может добавить расход и отметить перевод, если он одна из сторон.",
      ],
      [
        "Создатель",
        "Также перевыпускает приглашение и может отменить любую запись. При замене прежняя ссылка перестаёт действовать.",
      ],
      [
        "Приглашённый",
        "До вступления видит своё имя и состояние приглашения. Состав группы, расходы и название остаются скрыты.",
      ],
    ]) +
    links(
      ["product/join", "До вступления"],
      ["product/members", "Участники"],
      ["product/transfer", "Права на перевод"]
    ),
  "Скрытая кнопка описывает интерфейс, права проверяются на сервере. В демо роль и состояние ссылки переключаются локально.",
  ["product/empty", "Проверить отказ в доступе"]
)

kit(
  "checklist",
  "Проверка сценария",
  "list-checks",
  "Короткий маршрут для просмотра макетов на встрече. Начните с исходных данных группы «Поездка в Минск».",
  () =>
    `<div class="b-test"><progress max="6" value="0"></progress><output>0 из 6</output>${["Всего расходов 13 500 ₽, из них еда 6 000 ₽ и транспорт 7 500 ₽.", "У Саши нулевой баланс. Дима должен Пете 2 000 ₽.", "При делении 100 ₽ на троих одна доля на копейку больше.", "При ручном делении остаток виден до сохранения.", "После отметки возврата 2 000 ₽ все в расчёте, общие расходы прежние.", "После отмены возврата рекомендация снова видна."].map((x, i) => `<label><input type="checkbox" data-test="${i}"><span>${x}</span></label>`).join("")}</div>` +
    links(
      ["product/group", "Обзор"],
      ["product/split", "Доли"],
      ["product/transfer", "Возврат"],
      ["product/history", "История"]
    ),
  "При проверке долей выйдите из редактора без сохранения нового расхода. Отметки чек-листа сохраняются при переходе между экранами до перезагрузки.",
  ["product/desktop", "Обзор на компьютере"]
)

const install = `<link rel="stylesheet" href="css/fonts.css">
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/components.css">
<link rel="stylesheet" href="css/patterns.css">
<link rel="stylesheet" href="css/select.css">
<link rel="stylesheet" href="css/motion.css">
<script src="runtime/shared.js"></script>
<script src="runtime/select.js"></script>
<script src="runtime/patterns.js"></script>
<!-- Вставьте HTML из каталога в этом месте -->`

kit(
  "install",
  "Подключение",
  "braces",
  "В сервисе система собрана на React, а примеры гайда подходят любому сайту: это статические HTML, CSS и JavaScript.",
  () =>
    `<div class="b-code"><pre>${safe(install)}</pre>${btn("install", "Скопировать код", "copy")}</div>` +
    words([
      [
        "В сервисе",
        "Компоненты лежат в src/components/ui, предметные в src/components/domain, токены в src/app/globals.css. Правила и таблица компонентов: docs/design.md.",
      ],
      [
        "Компонент",
        "На другом сайте: в каталоге настройте вариант и скопируйте HTML. В исходник включено поведение примера. Подключите components.css, motion.css и shared.js. Для выпадающих списков добавьте select.css и select.js.",
      ],
      [
        "Паттерн",
        "Для интерактивных блоков нужны patterns.css, motion.css, shared.js и patterns.js. Ссылки указывают на экраны демо. В приложении замените их своими адресами.",
      ],
      [
        "Стили",
        "Шрифты лежат в папке fonts. Переменные в tokens.css и значения в tokens.json совпадают, это проверяет тест.",
      ],
    ]),
  "Набор служит для проектирования. Демо рассчитано на один пример экрана в документе. Перед выпуском подключите настоящие данные, обработку событий и проверку прав.",
  ["components/button", "Посмотреть кнопку"]
)

kit(
  "partnership-guidelines",
  "Совместные материалы",
  "handshake",
  "В совместной публикации сохраняем отдельные логотипы и обозначаем роль партнёра.",
  () =>
    `<div class="b-partner"><img src="assets/sochtemsya.svg" alt="Сочтёмся"><i></i><span>Партнёр</span></div>` +
    words([
      [
        "Равновесие",
        "Подбираем сопоставимый зрительный вес у двух подписей. Между ними оставляем ширину знака.",
      ],
      ["Цвет", "Для сложной палитры партнёра берём белую подложку."],
      ["Текст", "Сначала называем общий повод, затем объясняем вклад каждой стороны."],
    ]),
  "Замените слово «Партнёр» согласованным знаком второй стороны. Проверьте права на публикацию и разрешение на использование фотографий.",
  ["foundations/logo", "Логотип"]
)

kit(
  "stickers",
  "Стикеры и заставки",
  "sticker",
  "Графика для чатов, личных экранов и обложек поездок.",
  () =>
    pair(
      asset("sticker.svg", "Стикер", "lime", "sign"),
      asset("wallpaper.svg", "Заставка", "surface", "square")
    ) + asset("pattern.svg", "Общий узор", "surface", "photo"),
  "Знак хорошо читается на стикере от 48 px. Заставка 1170 × 2532 масштабируется под экран. Для печати предварительно проверьте лайм на пробном оттиске.",
  ["foundations/tapestries", "Конструктор узора"]
)
