/**
 * Screens of a group: overview, balances, explanation and history.
 *
 * @module prototype/group
 */
import { categories, categoryIcons } from "./data.js"
import {
  action,
  av,
  blank,
  btn,
  dir,
  disc,
  flower,
  icon,
  line,
  member,
  page,
  phrase,
  prettyDate,
  round,
  who,
} from "./parts.js"
import {
  cash,
  count,
  esc,
  headlineAmount,
  membersCount,
  money,
  movesCount,
  role,
  sum,
  tone,
} from "./format.js"
import { involved } from "./calculate.js"
import { store } from "./store.js"
import { categoryRows } from "./chart.js"
import { inviteBlock } from "./entry.js"

function groupNav() {
  const section = ["group", "desktop"].includes(store.screen) ? "group" : store.screen
  const items = [
    ["group", "Обзор"],
    ["balances", "Балансы"],
    ["history", "История"],
    ["members", "Участники"],
  ]
  const pos = items.findIndex(([id]) => id === section)
  const from = store.navStart?.page === store.screen ? store.navStart.percent : pos * 100
  return `<nav class="pr-nav" aria-label="Разделы группы">
      ${items.map(([id, label]) => `<button type="button" data-pr="go:${id}"${section === id ? ' aria-current="page"' : ""}>${label}</button>`).join("")}
      ${pos < 0 ? "" : `<i aria-hidden="true" style="--from:${from}%;--to:${pos * 100}%"></i>`}
    </nav>`
}

/** The top of the prototype. */
export function header() {
  const pub = ["welcome", "auth", "join"].includes(store.screen)
  return `<header class="pr-top">
      ${btn(pub ? "go:welcome" : "go:groups", '<img src="assets/sochtemsya.svg" alt="Сочтёмся">', "pr-logo")}
      ${pub || store.screen === "groups" || store.screen === "empty" ? "" : groupNav()}
      ${
        pub
          ? btn(
              store.screen === "auth" ? "register" : "login",
              store.screen === "auth" ? "Регистрация" : "Войти",
              "pr-soft pr-small"
            )
          : `<div class="pr-actions">${store.screen === "groups" ? btn("logout", "Выйти", "pr-text") : btn("go:groups", "Мои группы", "pr-text")}
          ${btn("profile", av(store.g.me), "pr-photo", 'aria-label="Профиль. Сменить участника и настроить пример" title="Сменить участника"')}</div>`
      }
    </header>`
}

function recommendations() {
  const plan = store.state.plan
  if (!plan.length) {
    const noData = !store.state.total
    return `<div class="pr-hero pr-success${store.settledGroup === store.g && !noData ? " pr-settled" : ""}">${flower()}${icon(noData ? "receipt" : "circle-check", 32)}
        <h3>${noData ? "Пока нет расходов" : "Все в расчёте"}</h3>
        <p>${noData ? "Здесь появится расчёт, когда вы добавите первую запись." : "У всех 0 ₽. Переводы больше не нужны."}</p>
        ${btn(noData ? "go:members" : "go:history", noData ? "Участники и ссылка" : "История операций", "pr-dark pr-small")}</div>`
  }
  const first = plan[0]
  return `<div class="pr-hero">${flower()}
      <p>${involved(first, store.g.me) ? (first.from === store.g.me ? "Вам нужно вернуть" : "Вам должны") : "Перевод между участниками"}</p>
      ${headlineAmount(first.amount)}
      <strong>${dir(first)}</strong>
      ${involved(first, store.g.me) ? markButton(first, 0) : `<p>Отметить может отправитель или получатель.</p>`}
      </div>${
        plan.length > 1
          ? `<details class="pr-info pr-all-moves"><summary>Все переводы · ${plan.length} ${icon("chevron-down", 18)}</summary><div class="pr-rows"><p>${movesCount(plan.length)} на ${money(sum(plan.map((t) => t.amount)))}. Первый показан выше. Отметить можно только свой перевод.</p>${plan
              .slice(1)
              .map(
                (t, i) =>
                  `<div class="pr-item pr-extra">${dir(t)}<b>${money(t.amount)}</b>${involved(t, store.g.me) ? markButton(t, i + 1) : ""}</div>`
              )
              .join("")}</div></details>`
          : ""
      }`
}

function markButton(t, index) {
  const text = index ? "Отметить" : "Отметить перевод"
  return btn(
    "move:" + index,
    text,
    index ? "pr-soft pr-small" : "pr-dark",
    `aria-label="${text}, от кого ${who(t.from)}, кому ${who(t.to)}, ${cash(t.amount)}"`
  )
}

/** How the balance of a member is made up. */
export function detailsOf(i) {
  const r = store.state.rows[i]
  const charges = r.entries.filter((row) => row.length === 4)
  const moves = r.entries.filter((row) => row.length === 2)
  const item = ([name, n, paid, part]) =>
    `<div class="pr-item"><div class="pr-main">${esc(name)}${paid !== undefined ? `<small>Оплата ${money(paid)} · доля ${money(part)}</small>` : ""}</div><b>${money(n, true)}</b></div>`
  return `<div class="pr-breakdown">
      <p>Оплачено − доля + отправлено − получено</p>
      <div class="pr-equation">${money(r.paid)} − ${money(r.share)} + ${money(r.sent)} − ${money(r.got)} = <b>${money(r.net, true)}</b></div>
      ${charges.map(item).join("")}
      ${moves.length ? "<p>Переводы</p>" + moves.map(item).join("") : ""}
      ${r.entries.length ? `<div class="pr-pair ${tone(r.net)}">${role(r.net)} <b>${money(r.net, true)}</b></div>` : "Расходов и переводов у участника пока нет."}
    </div>`
}

function balRows() {
  return `<div class="pr-rows">${store.state.rows
    .map(
      (r, i) => `<details><summary class="pr-item">${av(i)}
      <span class="pr-main"><strong>${member(i)}</strong><small>Оплата ${money(r.paid)} · доля ${money(r.share)}</small></span>
      <span class="pr-end ${tone(r.net)}"><b>${money(r.net, true)}</b><small>${role(r.net)}</small></span>${icon("chevron-down", 17)}</summary>${detailsOf(i)}</details>`
    )
    .join("")}</div>`
}

function table() {
  const trs = store.state.rows
    .map(
      (r, i) =>
        `<tr><th scope="row">${btn("detail:" + i, av(i) + member(i), "pr-text")}</th><td>${money(r.paid)}</td><td>${money(r.share)}</td><td>${money(r.sent - r.got, true)}${r.sent || r.got ? `<small>${r.sent ? "Отправлено " + cash(r.sent) : ""} ${r.got ? "Получено " + cash(r.got) : ""}</small>` : ""}</td><td class="${tone(r.net)}"><b>${money(r.net, true)}</b><small>${role(r.net)}</small></td></tr>`
    )
    .join("")
  return `<section class="pr-table"><p>Выберите имя, чтобы проверить расчёт по операциям.</p>
      <table><caption>Баланс = оплачено − доля + отправлено − получено</caption><thead><tr><th scope="col">Участник</th><th scope="col">Оплачено</th><th scope="col">Доля</th><th scope="col">Переводы</th><th scope="col">Баланс</th></tr></thead>
      <tbody>${trs}</tbody><tfoot><tr><th scope="row">Всего</th><td>${money(store.state.total)}</td><td>${money(store.state.total)}</td><td>0 ₽</td><td>0 ₽</td></tr></tfoot></table></section>`
}

function explain(open = false) {
  const raw = store.state.direct,
    plan = store.state.plan
  if (!raw.length && !plan.length) return ""
  return `<details class="pr-info" ${open ? "open" : ""}><summary>${icon("info", 19)} <span>Как получился расчёт<small>${movesCount(raw.length)} по расходам, ${plan.length} после зачёта</small></span> ${icon("chevron-down", 18)}</summary>
      <div class="pr-copy"><p>По расходам до зачёта нужно сделать ${movesCount(raw.length)} на ${money(sum(raw.map((x) => x.amount)))}.</p>
        ${raw.map((t) => `<div class="pr-pair">${dir(t)} <b>${money(t.amount)}</b></div>`).join("")}
        <p>Для каждого складываем оплаты, вычитаем доли и учитываем записанные переводы. Нулевой баланс означает, что участник уже в расчёте.</p>
        <strong>${plan.length ? `После зачёта остаётся ${movesCount(plan.length)} на ${money(sum(plan.map((t) => t.amount)))}.` : "После зачёта платить больше не нужно."}</strong>
        ${plan.map((t) => `<div class="pr-pair">${dir(t)}<b>${money(t.amount)}</b></div>`).join("")}
      </div></details>`
}

/** Balances of everybody. */
export function balances() {
  return page(
    "Балансы",
    `<div class="pr-mobile-bal">${balRows()}<div class="pr-total">Всего оплачено ${money(store.state.total)}<br>Сумма долей ${money(store.state.total)}<br>Сумма балансов 0 ₽</div></div>
      ${table()}${explain(true)}${btn("go:group", "К итогам группы", "pr-wide pr-soft")}`
  )
}

/** Records, the last one first. */
export function rowsOfHistory(max = Infinity, cat = null) {
  const list = store.g.logs
    .map((op, i) => ({ ...op, i }))
    .reverse()
    .filter((op) => cat === null || (!op.void && !op.isTransfer && op.cat === cat))
  if (!list.length)
    return blank(
      "history",
      "Здесь пока пусто",
      "Расходы и переводы появятся здесь после записи.",
      btn("go:expense", "Добавить расход")
    )
  return `<div class="pr-rows">${list
    .slice(0, max)
    .map(
      (
        t
      ) => `<button class="pr-item ${store.g.logs[t.i] === store.changedEntry ? "pr-recorded" : ""} ${t.void ? "pr-void" : ""}" type="button" data-pr="entry:${t.i}">
      ${t.isTransfer ? disc("arrow-left-right", 6, 21, true) : disc(categoryIcons[t.cat], t.cat, 21, true)}
      <span class="pr-main"><strong>${t.isTransfer ? dir(t) : phrase(t.title)}</strong>
      <small>${t.isTransfer ? "Перевод · отметка " + who(t.by) : categories[t.cat] + " · " + who(t.payer)}${t.void ? " · " + t.void : ""}</small></span>
      <span class="pr-end"><b>${money(t.amount)}</b><small>${prettyDate(t)}</small></span></button>`
    )
    .join("")}</div>`
}

/** The whole history. */
export function history() {
  return page(
    "История",
    `<p>${phrase(store.g.title)} · ${count(store.g.logs.length, ["операция", "операции", "операций"])}</p>
      ${rowsOfHistory(store.feedLimit)}${store.g.logs.length > store.feedLimit ? btn("more", "Показать ещё", "pr-wide pr-soft") : ""}
      <details class="pr-info"><summary>События группы ${icon("chevron-down")}</summary>
      ${[...store.g.info, ...store.g.names.map((n) => phrase(n) + " в группе")].map((v) => `<p>${v}</p>`).join("")}</details>`
  )
}

/** The main screen of a group. */
export function dashboard() {
  return `<div class="pr-dashboard">
      <div class="pr-pagehead"><div class="pr-main"><h2>${phrase(store.g.title)}</h2>${action("go:members", icon("users", 17) + " " + membersCount(store.g.names.length) + " " + icon("chevron-right", 15))}</div>
      ${btn("go:expense", icon("plus") + "Добавить расход", "pr-desktop-add")}</div>
      <div class="pr-columns">
        <section class="pr-plan">
          ${recommendations()}
          ${store.g.names.length === 1 && !store.state.total ? inviteBlock() : ""}
          ${store.g.names.length > 1 ? action("custom-move", "Отметить другой перевод") : ""}
        </section>
        <section class="pr-balances">
          ${line("Балансы", "balances")}${table()}<div class="pr-mobile-bal">${balRows()}</div>${explain()}
        </section>
        <section class="pr-spending">
          <div class="pr-total-heading"><div><div class="pr-caption">Общие расходы</div><div class="pr-sum">${money(store.state.total)}</div></div>${store.state.total ? round("go:categories", "arrow-up-right", "Открыть категории") : ""}</div>
          ${store.state.total ? categoryRows() : ""}
        </section>
        <section class="pr-recent">${line("История", "history")}${rowsOfHistory(4)}</section>
      </div>
      <div class="pr-bottom">${btn("go:expense", icon("plus") + "Добавить расход", "pr-wide")}</div>
    </div>`
}
