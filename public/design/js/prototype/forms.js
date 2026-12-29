/**
 * Forms of an expense and of a transfer, with their checks.
 *
 * @module prototype/forms
 */
import { categories, categoryIcons, expense, transfer } from "./data.js"
import {
  $,
  $$,
  av,
  blank,
  btn,
  dir,
  error,
  fieldSum,
  icon,
  member,
  options,
  page,
  submit,
  warn,
  who,
} from "./parts.js"
import { esc, membersCount, money, number, parse, role, sum, tone } from "./format.js"
import { involved, split } from "./calculate.js"
import { store } from "./store.js"

/** The form of a new or corrected expense. */
export function expenseForm() {
  const original = store.edit !== null ? store.g.logs[store.edit] : null
  const sample = store.screen === "split"
  const amount = original?.amount || (sample ? 10000 : 0)
  const payer = original?.payer ?? store.g.me
  const ids = store.g.names.map((_, i) => i)
  const shares = original?.shares || split(amount, ids, payer)
  const variants = ["Поровну", "Вручную"]
  return page(
    original ? "Правка расхода" : sample ? "Деление расхода" : "Новый расход",
    `<form data-form="expense" class="pr-form" novalidate autocomplete="off">
      <div class="pr-fields">
      ${fieldSum(amount)}
      <label class="pr-field">За что<input value="${esc(original?.title || (sample ? "Кофе" : ""))}" name="title" maxlength="100" placeholder="Например, завтрак" required></label>
      <div class="pr-two">
        <label class="pr-field">Категория<select name="cat">${options(categories, original?.cat || 0, categoryIcons)}</select></label>
        <label class="pr-field">Кто платил<select name="payer" data-people="true">${options(store.g.names, payer)}</select></label>
      </div>
      <fieldset><legend>Как разделить</legend>
        <div class="pr-segment">
          ${variants.map((s, i) => `<label><input name="manual" type="radio" value="${i}" ${!!original?.manual === !!i ? "checked" : ""}><span>${s}</span></label>`).join("")}
          <div class="pr-highlight" aria-hidden="true">${variants.map((s) => `<span data-label="${s}"></span>`).join("")}</div>
        </div>
      </fieldset>
      </div><div class="pr-fields">
      <fieldset><legend>Кто участвует</legend>
        <label class="pr-check pr-item"><input name="everyone" type="checkbox">Все участники</label>
        ${store.g.names
          .map(
            (
              n,
              i
            ) => `<div class="pr-item pr-share"><label class="pr-check"><input type="checkbox" name="person" value="${i}" ${i in shares ? "checked" : ""}>${member(i)}</label>
          <span class="pr-calc"></span><input inputmode="decimal" name="part" aria-label="Доля в рублях, ${who(i)}" maxlength="20" value="${shares[i] ? number(shares[i]) : ""}" placeholder="0 ₽"></div>`
          )
          .join("")}
      </fieldset>
      <div class="pr-summary" role="status"></div>
      ${error}${submit(original ? "Сохранить правки" : "Добавить расход")}</div>
    </form>`,
    original ? "history" : "group"
  )
}

/** Reads and checks the expense, updates the summary. */
export function readExpense(form) {
  const fields = form.elements
  const amount = parse(fields.amount.value),
    payer = +fields.payer.value
  const manual = fields.manual.value === "1"
  const people = $$("[name=person]"),
    ids = people.filter((n) => n.checked).map((n) => +n.value)
  const check = fields.everyone
  check.checked = ids.length === people.length
  check.indeterminate = !!ids.length && !check.checked
  const shares = split(amount || 0, ids, payer)
  $$(".pr-share").forEach((row, i) => {
    const part = row.querySelector("[name=part]")
    const calc = row.querySelector(".pr-calc")
    part.hidden = part.disabled = !manual || !people[i].checked
    calc.innerHTML = people[i].checked && amount && !manual ? money(shares[i]) : ""
    if (!part.hidden) shares[i] = parse(part.value)
  })
  const left = (amount || 0) - sum(Object.values(shares))
  const issue = !amount
    ? "Введите сумму от 0,01 до 10 000 000 ₽ с точностью до копейки."
    : !ids.length
      ? "Выберите хотя бы одного участника."
      : !manual && amount < ids.length
        ? "Меньше копейки на человека. Увеличьте сумму или уберите участника."
        : manual && Object.values(shares).some((n) => !n)
          ? "Введите для каждого участника долю от 0,01 ₽."
          : left
            ? "Сумма долей должна совпасть с суммой расхода."
            : ""
  const extra =
    !manual && amount % ids.length
      ? ids.filter((i) => shares[i] > Math.floor(amount / ids.length))
      : []
  $(".pr-summary").innerHTML =
    `${manual ? "Распределено " + money(sum(Object.values(shares))) + " из " + money(amount || 0) : ""}
      <div class="pr-pair"><b>${manual ? (left < 0 ? "Сверх суммы" : "Осталось") : "Всего"}</b><strong>${money(manual ? Math.abs(left) : amount || 0)}</strong></div>
      <small>${issue || (manual ? "Сумма долей совпадает с расходом." : extra.length ? "Дополнительную копейку получат " + extra.map(who).join(", ") + ". По порядку вступления, начиная с плательщика, если он участвует." : membersCount(ids.length) + ", поровну.")}</small>`
  const name = fields.title.value.trim()
  return {
    issue: issue || (!name ? "Укажите, за что заплатили." : ""),
    op: expense(name, +fields.cat.value, amount, payer, shares, manual, store.g.me),
  }
}

/** The form of a transfer that has been made. */
export function transferForm() {
  if (store.g.names.length < 2)
    return page(
      "Возврат долга",
      blank(
        "users",
        "Вы пока одни в группе",
        "Пригласите участников, чтобы записать перевод.",
        btn("go:members", "Пригласить")
      )
    )
  if (!store.chosen) store.chosen = store.state.plan.find((t) => involved(t, store.g.me))
  const custom = !store.chosen || store.mode === "custom"
  const out = !store.chosen || store.g.me === store.chosen.from
  const id = store.chosen
    ? out
      ? store.chosen.to
      : store.chosen.from
    : store.g.me === 0
      ? 1
      : 0
  const peer = `<select name="peer" data-people="true">${store.g.names.map((_, i) => (i === store.g.me ? "" : `<option value="${i}" data-tone="${i % 6}" ${i === id ? "selected" : ""}>${who(i)}</option>`)).join("")}</select>`
  return page(
    "Возврат долга",
    `<form class="pr-form" data-form="transfer" novalidate>
      <div class="pr-fields">
      ${store.chosen ? `<div class="pr-actions">${btn("recommended", "По рекомендации", (custom ? "pr-soft" : "pr-dark") + " pr-small", 'aria-pressed="' + !custom + '"')}${btn("custom-move", "Своя сумма", (custom ? "pr-dark" : "pr-soft") + " pr-small", 'aria-pressed="' + custom + '"')}</div>` : ""}
      ${
        custom
          ? `<div class="pr-two"><label class="pr-field">${member(store.g.me)}<select name="direction">${options(["Отправляю", "Получаю"], out ? 0 : 1)}</select></label><label class="pr-field">Вторая сторона${peer}</label></div>`
          : `<div class="pr-item">${av(store.chosen.from)}<strong class="pr-main">${dir(store.chosen)}</strong>${av(store.chosen.to)}</div>`
      }
      ${fieldSum(store.chosen?.amount, !custom)}
      </div><div class="pr-fields">
      <div class="pr-summary" aria-live="polite"></div>
      ${warn("Сервис деньги не переводит. Отмечайте только состоявшийся перевод. Запись появится в истории, балансы обновятся. Общие расходы останутся прежними.")}
      ${error}${submit("Подтвердить отметку")}
      <details class="pr-info"><summary>Сценарии проверки ${icon("chevron-down", 17)}</summary>
        <label class="pr-field">При подтверждении<select name="scenario">
          <option value="ok">Сохранить как обычно</option>
          ${custom ? "" : '<option value="stale">Другой участник уже внёс платёж</option>'}
          <option value="offline">Ответ не пришёл</option>
        </select></label>
      </details></div>
    </form>`
  )
}

/** Reads and checks the transfer, shows the balances after it. */
export function readTransfer(form) {
  const { peer, direction, amount } = form.elements
  const from = peer && direction.value === "1" ? +peer.value : store.g.me
  const to = peer && direction.value === "0" ? +peer.value : store.g.me
  const op = peer
    ? transfer(from, to, parse(amount.value), store.g.me)
    : transfer(store.chosen.from, store.chosen.to, store.chosen.amount, store.g.me)
  const a = store.state.rows[op.from].net,
    b = store.state.rows[op.to].net
  const over = op.amount > Math.max(0, Math.min(-a, b))
  const same = store.g.logs.some(
    (t) => !t.void && t.from === op.from && t.to === op.to && op.amount === t.amount
  )
  const issue = op.amount
    ? ""
    : "Введите сумму от 0,01 до 10 000 000 ₽ с точностью до копейки."
  const after = (i, val) =>
    `<div class="pr-pair"><strong>${who(i)}</strong><span class="pr-end ${tone(val)}">${money(val, true)}<small>${role(val)}</small></span></div>`
  $(".pr-summary").innerHTML =
    issue ||
    `<p>После отметки ${dir(op)} на ${money(op.amount)}</p>
      ${after(op.from, a + op.amount)}${after(op.to, b - op.amount)}
      ${over ? warn("Переплата. Перевод больше текущего долга. Проверьте направление и сумму.") : ""}
      ${same ? warn("В истории уже есть такой перевод. Продолжайте, если это ещё один платёж.") : ""}`
  return { op, issue }
}
