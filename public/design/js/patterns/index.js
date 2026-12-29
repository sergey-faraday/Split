/**
 * The page of a pattern: a live example and the HTML to copy.
 *
 * The order of the imports is the order of the patterns in the catalogue.
 *
 * @module patterns
 */
import { copyIcon, examples, ico } from "./kit.js"
import "./product.js"
import "./sections.js"
import "./stories.js"

const { copyMessage, bind } = window.Patterns

function markup(id) {
  const contents = examples.get(id).demo()
  return `<div class="pt-example" data-pattern="${id}">\n${contents}\n</div>`
}

function html(id) {
  const template = markup(id)
  const interactive = /data-pt=|class="pt-(?:tabs|form|progress)/.test(template)
  const init = interactive
    ? "\n<script>window.Patterns.bind(document.currentScript.previousElementSibling)<" +
      "/script>"
    : ""
  return (
    "<!-- Подключите fonts.css, tokens.css, patterns.css и motion.css. Перед примером подключите shared.js" +
    (interactive ? " и patterns.js." : ".") +
    " Сохраните папку assets и замените ссылки на свои. -->\n" +
    template +
    init
  )
}

/** Shows the page of one pattern. */
export function mount(el, id) {
  const example = examples.get(id)
  if (!example) return
  const { usage, check } = example
  el.innerHTML = `<div class="ds-doc pt-doc">
      ${markup(id)}
      <div class="ds-code">
        <div class="ds-code-head">
          <button type="button" aria-expanded="false" aria-controls="pt-source-${id}">${ico("chevron-down", 18)}Код примера</button>
          <button type="button" data-pt="copy-markup">${copyIcon(17)}Скопировать HTML</button>
        </div>
        <pre class="ds-source" id="pt-source-${id}" hidden tabindex="0"></pre>
      </div>
      <div class="ds-rules"><section><h3>Применение</h3><p>${usage}</p></section>
      <section><h3>Что проверить</h3><p>${check}</p></section></div>
    </div>`
  const source = el.querySelector(".ds-source")
  const toggle = el.querySelector(".ds-code-head [aria-expanded]")
  source.textContent = html(id)
  toggle.onclick = () => {
    source.hidden = !source.hidden
    toggle.setAttribute("aria-expanded", String(!source.hidden))
  }
  el.querySelector('[data-pt="copy-markup"]').onclick = (e) =>
    copyMessage(e.currentTarget, source.textContent)
  bind(el.querySelector(".pt-example"))
}

export { items } from "./kit.js"
