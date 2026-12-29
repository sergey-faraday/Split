/**
 * The table of contents: every section with its title, icon, description and topics.
 *
 * A new section is one line here, a new topic is registered in the folder of its section.
 *
 * @module catalog
 */
import { items as cases } from "./case/index.js"
import { items as foundations, about, resources } from "./foundations/index.js"
import { items as components } from "./components/index.js"
import { items as patterns } from "./patterns/index.js"
import { screens } from "./prototype/index.js"

/** Sections of the menu: title, icon, description and topics. */
export const data = {
  foundations: [
    "Основы",
    "swatch-book",
    "Фирменный стиль, типографика, сетка и правила общения.",
    foundations,
  ],
  components: [
    "Компоненты",
    "blocks",
    "Выберите элемент, проверьте его состояния и скопируйте пример.",
    components,
  ],
  patterns: [
    "Паттерны",
    "panels-top-left",
    "Готовые сочетания компонентов для приложения и сайта.",
    patterns,
  ],
  product: [
    "Экраны",
    "smartphone",
    "Прототип, на котором проверяли экраны до кода. Изменения живут в этой вкладке до перезагрузки, готовый сервис открывается отдельно.",
    screens,
  ],
  resources: [
    "Ресурсы",
    "folder-down",
    "Материалы для дизайна, разработки и проверки продукта.",
    resources,
  ],
  case: [
    "Кейс",
    "milestone",
    "Как я сделал «Сочтёмся» с ИИ-агентами: пять этапов, от задания до проверенного кода.",
    cases,
  ],
  about: [
    "О системе",
    "compass",
    "Зачем мы сделали «Сочтёмся» и как развивать дизайн вместе.",
    about,
  ],
}

/** Addresses of the sections, in the order of the menu. */
export const keys = Object.keys(data)

/** Every topic with its full address. The search looks here. */
export const index = keys.flatMap((section) =>
  data[section][3].map((item) => ({ ...item, section, url: section + "/" + item.id }))
)
