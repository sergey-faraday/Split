/**
 * The base of the interface: grid, spacing, sizes, radii and focus.
 *
 * @module foundations/interface
 */
import {
  btn,
  copyPair,
  excerpt,
  select,
  slider,
  style,
  title,
  tokenRows,
  words,
} from "./kit.js"
import { icon } from "../icons.js"
import { tokens as Tokens } from "../tokens.js"

style(
  "grid",
  "Сетка",
  "columns-3",
  "Четыре колонки на телефоне, восемь на планшете и двенадцать на компьютере.",
  () =>
    `<div class="b-sandbox"><div class="b-grid"></div><div class="b-inputs">${select(
      "cols",
      "Пример",
      [
        ["4", "360 px"],
        ["8", "768 px"],
        ["12", "1280 px"],
      ]
    )}<p class="b-grid-info"></p></div></div>` +
    words([
      [
        "360-767 px",
        "Поля 16 px. Подписи ставим над суммами. Формы занимают доступную ширину.",
      ],
      ["768-1199 px", "Поля 24 px. Восемь колонок, место для таблицы расчёта."],
      [
        "От 1200 px",
        "Поля 32 px. Основное содержание до 1280 px. Разделяем план переводов и историю.",
      ],
    ]),
  "Подстраивайте внутреннюю сетку по ширине контейнера. Сохраняйте смысловой порядок блоков при переходе в одну колонку.",
  ["product/desktop", "Пример на компьютере"]
)

style(
  "spacing",
  "Интервалы",
  "move-horizontal",
  "Шаг 4 px связывает расстояния между подписями, полями и разделами.",
  () => tokenRows("space", "bar") + copyPair(),
  "Начните с 4-8 px между подписью и значением, 12-16 px между связанными элементами и 24-40 px между разделами. Нажатие копирует CSS-переменную.",
  ["foundations/padding", "Внутренние отступы"]
)

style(
  "padding",
  "Внутренние отступы",
  "frame",
  "Подберите расстояние от края карточки до текста. Цветная рамка показывает свободное место.",
  () =>
    `<div class="b-sandbox"><div class="b-padding"><div>${icon("utensils")} Ужин <strong>6 000 ₽</strong></div></div>${slider("pad", "Отступ, px", 4, 48, 20, 4)}</div>` +
    words([
      ["Кнопка", "От 20 px по горизонтали и 12 px по вертикали."],
      ["Строка", "От 12 px сверху и снизу. Соседние суммы выравнивайте по правому краю."],
      ["Карточка", "16 px на телефоне и 24 px на широком экране."],
    ]),
  "Проверьте длинное имя и сумму с копейками при минимальной ширине экрана.",
  ["components/list-item", "Строка списка"]
)

style(
  "size",
  "Размеры",
  "ruler",
  "Видимый значок может быть маленьким. Область нажатия остаётся удобной для пальца.",
  () =>
    tokenRows("size", "size") +
    words([
      ["16-20 px", "Встроенный символ и иконка в подписи."],
      ["24 px", "Главное действие на панели."],
      ["44-56 px", "Область нажатия на телефоне, высота полей и больших кнопок."],
    ]),
  "Отделяйте соседние интерактивные зоны. При увеличении текста кнопка должна расти вместе с подписью.",
  ["components/circular-button", "Круглая кнопка"]
)

style(
  "radius",
  "Скругления и тени",
  "square-round-corner",
  "Внешняя поверхность мягче вложенной. Тени отделяют всплывающее содержимое от страницы.",
  () =>
    tokenRows("radius", "radius") +
    title("Уровни глубины") +
    `<div class="b-shadows">${Object.keys(Tokens.shadow)
      .map(
        (k) =>
          `<button style="box-shadow:var(--${k})" data-clip="var(--${k})">${k}</button>`
      )
      .join("")}</div>`,
  "Плашки и основные кнопки скругляем полностью. Для поля используем 16 px, для карточки 24 px. У списка без подложки оставляем прямые углы.",
  ["components/bottom-sheet", "Нижняя панель"]
)

style(
  "focus-states",
  "Фокус",
  "scan",
  "Перемещайтесь клавишей Tab. У каждого элемента в фокусе есть заметная внешняя рамка.",
  () =>
    `<div class="b-sandbox"><div class="b-inputs"><label class="b-label">Название<input type="text" value="Ужин"></label>${select(
      "food",
      "Категория",
      [
        ["eat", "Еда"],
        ["other", "Другое"],
      ]
    )}${btn("confirm", "Готово", "check")}</div><p role="status" data-confirm></p></div>` +
    excerpt(
      "Скопировать CSS",
      ":focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }"
    ),
  "Порядок Tab следует за чтением. При ошибке переведите фокус в первое проблемное поле. После закрытия диалога верните фокус на кнопку вызова.",
  ["components/modal", "Диалог"]
)
