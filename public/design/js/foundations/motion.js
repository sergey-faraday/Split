/**
 * Motion: the live example with receipts, the lab of curves and their controls.
 *
 * @module foundations/motion
 */
import { a, btn, excerpt, items, links, select, style, title, words } from "./kit.js"
import { icon } from "../icons.js"
import { tokens as Tokens } from "../tokens.js"

// Keep the example local to this page. Replaying it never writes to Product.
const receipts = [
  {
    title: "Такси",
    glyph: "car",
    color: "mint",
    paid: "Дима",
    shares: [
      ["Дима", 500],
      ["Петя", 1000],
    ],
  },
  {
    title: "Билеты",
    glyph: "ticket",
    color: "lavender",
    paid: "Петя",
    shares: [
      ["Петя", 3000],
      ["Саша", 3000],
    ],
  },
  {
    title: "Ужин",
    glyph: "utensils",
    color: "rose",
    paid: "Саша",
    shares: [
      ["Саша", 3000],
      ["Дима", 3000],
    ],
  },
]
const receiptTotal = (receipt) =>
  receipt.shares.reduce((total, [, part]) => total + part, 0)
const rubles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽"

const expenses = () => `<section class="mx-expenses" aria-labelledby="mx-total">
    <div class="mx-head"><h3 id="mx-total">Расходы</h3><b>${rubles(receipts.reduce((total, r) => total + receiptTotal(r), 0))}</b></div>
    <div class="mx-picker" role="radiogroup" aria-label="Посмотреть доли по расходу">
      <i class="mx-marker" aria-hidden="true"></i>
      ${receipts
        .map(
          (r, i) => `<label class="mx-row">
        <input class="visually-hidden" type="radio" name="mx-receipt" value="${i}" ${i === 0 ? "checked" : ""}>
        <span class="mx-symbol" style="background:var(--${r.color})">${icon(r.glyph, 19)}</span>
        <span>${r.title}<small>Оплатил ${r.paid}</small></span>
        <b>${rubles(receiptTotal(r))}</b><span class="mx-tick">${icon("check", 14)}</span>
      </label>`
        )
        .join("")}
    </div>
    <div class="mx-split" role="status" aria-atomic="true">
      <span class="visually-hidden"></span>
      <div class="mx-meter" aria-hidden="true"><i></i></div>
      <div class="mx-people"><span></span><span></span></div>
    </div>
  </section>`

const motionBar = () => `<div class="mx-options">
    <label><input type="checkbox" data-control="slow">Замедлить втрое</label>
    <label><input type="checkbox" role="switch" data-control="reduce">Меньше движения</label>
    <small hidden>Включено в настройках устройства</small>
  </div>`

const motionDemo = () => `<div class="mx-lab">
    <div class="mx-scene">
      <div class="mx-card">
        <div class="mx-top"><span>${icon("plane", 18)}<span class="ds-phrase">Поездка в Минск</span></span><button type="button" class="round" aria-label="Как получилась сумма" data-do="sheet" aria-haspopup="dialog">${icon("info", 20)}</button></div>
        <div class="mx-result" role="status" aria-atomic="true">
          <div class="mx-amount"><span><span class="visually-hidden">Дима переводит Пете</span><span aria-hidden="true">Дима ${icon("arrow-right", 18)} Петя</span></span><b>2 000 ₽</b></div>
          <div class="b-motion" aria-hidden="true"><div><img src="assets/sochtemsya-mark.svg" alt=""><img src="assets/sochtemsya-mark.svg" alt=""></div><b>Все в расчёте</b></div>
        </div>
        <button type="button" data-do="settle" class="pill primary" aria-haspopup="dialog">Отметить перевод</button>
      </div>
      ${expenses()}
      <div class="mx-toast" aria-hidden="true">${icon("check", 18)}Перевод отмечен</div>
    </div>
    ${motionBar()}
    <dialog class="mx-dialog" aria-labelledby="mx-title" aria-describedby="mx-copy">
      <h3 id="mx-title">Отметить перевод?</h3>
      <p id="mx-copy">Дима уже вернул Пете <b>2 000 ₽</b>? В этом примере изменится только карточка.</p>
      <div class="actions">${btn("dismiss", "Отмена")}<button class="pill primary" type="button" data-do="accept">Да, отметить</button></div>
    </dialog>
    <dialog class="mx-dialog mx-sheet" aria-labelledby="mx-details">
      <h3 id="mx-details">Откуда сумма</h3>
      <p>Доля Димы за ужин 3 000 ₽, за такси 500 ₽. За такси он заплатил целиком.</p>
      ${words([
        ["Доля Димы", "3 500 ₽"],
        ["Оплатил Дима", "1 500 ₽"],
        ["Разница", "2 000 ₽"],
      ])}
      <button class="pill primary" type="button" data-do="dismiss">Понятно</button>
    </dialog>
  </div>`

style(
  "motion-system",
  "Движение",
  "orbit",
  "Выберите расход, чтобы увидеть доли друзей. Нажмите на значок информации для разбора долга или отметьте перевод.",
  () =>
    motionDemo() +
    `<div class="actions"><a href="#/product/desktop" class="pill primary">${icon("monitor", 19)}Обзор на компьютере${icon("arrow-up-right", 18)}</a>${a("foundations/transitions", "Настроить переход")}</div>` +
    title("Мышь, клавиатура и касание") +
    words([
      [
        "Наведение",
        "Значок реагирует на курсор, а выбранный расход остаётся на месте. Можно пройтись мышью по списку и сохранить видимыми нужные доли.",
      ],
      [
        "Выбор",
        "Щёлкните по строке или коснитесь её. Подсветка переместится к новому расходу. Диаграмма покажет соотношение долей, точные суммы появятся сразу.",
      ],
      [
        "Клавиатура",
        "Нажмите Tab, чтобы перейти к списку, и переключайте расходы стрелками. Рамка фокуса видна сразу. Escape закрывает окно и возвращает фокус на кнопку.",
      ],
    ]) +
    title("Когда нужен отклик") +
    words([
      [
        "Сразу",
        "Ввод суммы, пересчёт долей, поиск и управление с клавиатуры. Человек сразу видит результат.",
      ],
      [
        "120-160 мс",
        "При наведении меняется цвет. Под пальцем кнопка сжимается до 97% и отпускается вместе с нажатием.",
      ],
      [
        "180-200 мс",
        "Подсказка раскрывается от своей кнопки. Уведомление мягко появляется снизу. При повторном нажатии движение меняет направление.",
      ],
      [
        "250 → 200 мс",
        "Окно появляется из центра, увеличиваясь с 96% до 100%. Закрывается тем же путём чуть быстрее. В конце расчёта две части знака сходятся за 250 мс.",
      ],
      ["360 → 250 мс", "Панель выезжает от края экрана и возвращается к нему."],
    ]) +
    links(
      ["components/bottom-sheet", "Нижняя панель"],
      ["components/snackbar", "Уведомление"],
      ["product/balances", "Балансы группы"]
    ),
  "«Меньше движения» действует во всей витрине до перезагрузки. Настройка устройства имеет приоритет. Замедление работает только в этом примере.",
  ["foundations/transitions", "Настроить переход"]
)
items.find((item) => item.id === "motion-system").aliases =
  "анимация анимации UI motion наведение desktop"
const times = Object.entries(Tokens.motion).filter(([name]) =>
  name.startsWith("duration-")
)
const curves = [
  ["out", "Замедление"],
  ["in-out", "Разгон и остановка"],
  ["drawer", "Выезд панели"],
]

style(
  "transitions",
  "Переходы",
  "move-right",
  "Выберите кривую и время. Нажмите ещё раз на ходу, чтобы развернуть движение.",
  () =>
    `<div class="mx-lab mx-timing">
      <div class="mx-chart">
        <svg viewBox="0 0 240 132" aria-hidden="true">
          <path d="M10 10H230V122H10ZM10 66H230M120 10V122" fill="none" stroke="currentColor" opacity=".16"/>
          <path d="M10 122L230 10" stroke="currentColor" stroke-dasharray="3 5" opacity=".36"/>
          <path class="mx-curve" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
        </svg>
        <code></code>
        <div class="b-track"><div><i>${icon("arrow-right-left", 24)}</i></div></div>
      </div>
      <div class="b-inputs">${select(
        "speed",
        "Время",
        times.map(([k, v]) => [k, v.replace("ms", " мс")])
      )}${select("ease", "Кривая", curves)}${btn("go", "Запустить", "play")}</div>
      ${motionBar()}
      ${excerpt("Скопировать CSS перехода", "transition")}
    </div>` +
    title("Переменные движения") +
    Object.entries(Tokens.motion)
      .map(([k, v]) => excerpt("--" + k + " · " + v, "var(--" + k + ")"))
      .join(""),
  "Для появления элемента используйте замедление. Чтобы переключить вкладку, плавно разгоняйте и останавливайте индикатор. Для панели выберите «Выезд панели».",
  ["components/drawer", "Боковая панель"]
)

/** Wires the example of motion or the lab of curves. */
export function mountMotion(lab) {
  const $ = (selector) => lab.querySelector(selector),
    control = (key) => $('[data-control="' + key + '"]')
  const slow = control("slow"),
    reduce = control("reduce"),
    track = $(".b-track>div")
  function sync() {
    reduce.checked = SochMotion.reduced
    reduce.disabled = SochMotion.systemReduced
    $(".mx-options small").hidden = !SochMotion.systemReduced
    slow.disabled = SochMotion.reduced
    if (slow.disabled) slow.checked = false
    for (const [name, time] of times) {
      if (slow.checked) lab.style.setProperty("--" + name, parseInt(time, 10) * 3 + "ms")
      else lab.style.removeProperty("--" + name)
    }
  }
  function curve() {
    const time = "var(--" + control("speed").value + ")",
      key = "ease-" + control("ease").value
    const [x1, y1, x2, y2] = Tokens.motion[key]
      .replace("cubic-bezier(", "")
      .replace(")", "")
      .split(",")
      .map(Number)
    $(".mx-curve").setAttribute(
      "d",
      `M10 122C${10 + 220 * x1} ${122 - 112 * y1} ${10 + 220 * x2} ${122 - 112 * y2} 230 10`
    )
    $(".mx-chart code").textContent = Tokens.motion[key]
    track.style.setProperty("--mx-time", time)
    track.style.setProperty("--mx-ease", "var(--" + key + ")")
    $(".b-snippet").dataset.clip = `@media (prefers-reduced-motion: no-preference) {
  .element { transition: transform ${time} var(--${key}); }
}`
  }
  lab.addEventListener("soch-motion-change", sync)
  slow.addEventListener("change", sync)
  reduce.addEventListener("change", () => SochMotion.setReduced(reduce.checked))
  sync()
  if (track) {
    control("speed").value = "duration-base"
    control("speed").addEventListener("change", curve)
    control("ease").addEventListener("change", curve)
    curve()
    $('[data-do="go"]').addEventListener("click", () => {
      track.classList.toggle("is-end")
    })
    return
  }
  const trigger = $('[data-do="settle"]'),
    confirm = $(".mx-dialog"),
    scene = $(".mx-scene")
  function selectReceipt() {
    const index = Number($(".mx-row input:checked").value),
      receipt = receipts[index]
    $(".mx-marker").style.transform = "translateY(" + index * 100 + "%)"
    $(".mx-meter i").style.transform =
      "translateX(" + (receipt.shares[0][1] / receiptTotal(receipt) - 1) * 100 + "%)"
    $(".mx-split .visually-hidden").textContent =
      "Доли по расходу «" + receipt.title + "». "
    lab.querySelectorAll(".mx-people span").forEach((el, i) => {
      const [name, part] = receipt.shares[i]
      el.textContent = name + " · " + rubles(part)
    })
  }
  $(".mx-picker").addEventListener("change", selectReceipt)
  selectReceipt()
  let hideToast
  function settle(done) {
    clearTimeout(hideToast)
    scene.classList.toggle("is-done", done)
    $(".mx-amount").setAttribute("aria-hidden", String(done))
    $(".b-motion").setAttribute("aria-hidden", String(!done))
    trigger.textContent = done ? "Повторить пример" : "Отметить перевод"
    trigger.setAttribute("aria-haspopup", done ? "false" : "dialog")
    $(".mx-toast").classList.toggle("show", done)
    if (done)
      hideToast = setTimeout(
        () => $(".mx-toast").classList.remove("show"),
        slow.checked ? 3600 : 2200
      )
  }
  lab.addEventListener("click", (e) => {
    if (e.target.matches("dialog")) {
      const r = e.target.getBoundingClientRect()
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        e.target.close()
    }
    switch (e.target.closest("[data-do]")?.dataset.do) {
      case "sheet":
        $(".mx-sheet").showModal()
        break
      case "dismiss":
        e.target.closest("dialog").close()
        break
      case "settle":
        if (scene.classList.contains("is-done")) settle(false)
        else confirm.showModal()
        break
      case "accept":
        confirm.close()
        settle(true)
        break
    }
  })
}
