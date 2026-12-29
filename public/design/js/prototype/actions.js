/**
 * What happens after a click, a change of a field and a submit.
 *
 * @module prototype/actions
 */
import { categories, invitation, transfer } from "./data.js"
import { LIMIT, MAX, cash, money, number, parse } from "./format.js"
import {
  $,
  $$,
  action,
  av,
  btn,
  dir,
  error,
  icon,
  member,
  phrase,
  route,
  submit,
  warn,
  who,
} from "./parts.js"
import { calculate, involved, split } from "./calculate.js"
import { reset, store } from "./store.js"
import { detailsOf, rowsOfHistory } from "./group.js"
import { readExpense, readTransfer } from "./forms.js"
import { canChange, modal, showEntry, showError } from "./dialogs.js"
import { mount } from "./index.js"

const overflow =
  "После этой операции баланс участника превысил бы 30 000 000 000 ₽. Изменения не сохранены."

function commit(op, idx = null) {
  const limit = op.isTransfer ? 1000 : 2000
  if (
    idx === null &&
    store.g.logs.filter((t) => !t.void && !!t.isTransfer === !!op.isTransfer).length >=
      limit
  )
    return "Достигнут лимит в " + limit + (op.isTransfer ? " переводов." : " расходов.")
  const prior = store.g.logs[idx]
  if (prior) prior.void = "Исправлен"
  store.g.logs.push({ ...op, date: new Date().toISOString() })
  const result = calculate(store.g)
  if (result.rows.some((r) => Math.abs(r.net) > LIMIT)) {
    store.g.logs.pop()
    if (prior) delete prior.void
    return overflow
  }
  if (prior) {
    prior.replacement = store.g.logs.length - 1
    store.g.logs.at(-1).original = idx
    store.g.info.unshift(
      `Правка от ${who(store.g.me)}. Было ${phrase("«" + prior.title + "»,")} ${cash(prior.amount)}. Стало ${phrase("«" + op.title + "»,")} ${cash(op.amount)}.`
    )
  }
  store.state = result
  return ""
}

/** Every submitted form. */
export function onSubmit(e) {
  e.preventDefault()
  const form = e.target
  if (form.dataset.busy) return
  const kind = form.dataset.form
  const f = form.elements
  if (kind === "auth") {
    if (f.nick && !f.nick.value.trim()) return showError(form, "Введите имя.")
    if (!f.mail.checkValidity())
      return showError(form, "Введите почту, например name@example.test.")
    if (f.secret.value.length < 15)
      return showError(form, "Пароль должен содержать не меньше 15 символов.")
    store.invitedName = f.nick?.value.trim() || f.mail.value.split("@")[0].slice(0, 40)
    f.secret.value = ""
    if (store.pendingInvite) {
      store.pendingInvite = false
      store.inviteState = "ready"
      return go("join")
    }
    return go("groups")
  }
  if (kind === "new") {
    const title = f.title.value.trim()
    if (!title) return showError(form, "Напишите название группы.")
    store.groups.push(
      (store.g = {
        names: [store.invitedName],
        me: 0,
        logs: [],
        info: [],
        title,
        symbol: "users",
        invite: invitation(store.groups.length),
      })
    )
    return go("group", "Группа создана. Пригласите друзей по ссылке.")
  }
  const move = kind === "transfer"
  const { issue, op } = move ? readTransfer(form) : readExpense(form)
  if (issue) return showError(form, issue)
  if (move) {
    if (!involved(op, store.g.me) || op.from === op.to)
      return showError(form, "Проверьте участников перевода.")
    if (!f.peer) {
      if (f.scenario.value === "stale") {
        const amount = Math.min(MAX, Math.max(1, Math.floor(op.amount * 0.75)))
        const err = commit(
          transfer(op.from, op.to, amount, store.g.me === op.from ? op.to : op.from)
        )
        if (err) return showError(form, err)
      }
      if (
        !store.state.plan.some(
          (t) => t.from === op.from && t.to === op.to && t.amount === op.amount
        )
      ) {
        const next = store.state.plan.find((t) => involved(t, store.g.me))
        form.dataset.busy = "true"
        modal(
          "План изменился",
          `<div class="pr-form"><p>Ваша отметка не сохранена. ${next ? "Теперь " + dir(next) + " " + cash(next.amount) + "." : "Для вас больше нет рекомендаций."}</p>
            ${next ? btn("move:" + store.state.plan.indexOf(next), "Новая рекомендация", "pr-wide") : btn("go:group", "К группе", "pr-wide")}
            ${btn("custom-move", "Указать фактическую сумму", "pr-soft pr-wide")}</div>`
        )
        $("dialog").onclose = () => {
          if (form.isConnected) refreshPlan()
        }
        return
      }
    }
  }
  const err = commit(op, move ? null : store.edit)
  if (err) return showError(form, err)
  form.dataset.busy = "true"
  if (f.scenario?.value === "offline") {
    form.innerHTML =
      warn(
        "Не удалось подтвердить сохранение. Проверьте историю, прежде чем отметить перевод повторно."
      ) + btn("verify", "Проверить запись", "pr-wide")
    return
  }
  // Only the confirmed final transfer earns the accent, never a routine dashboard render.
  if (move && !store.state.plan.length) store.settledGroup = store.g
  store.changedEntry = store.g.logs.at(-1)
  go(
    "group",
    move
      ? "Перевод отмечен. Балансы обновлены."
      : store.edit === null
        ? "Расход добавлен. Балансы обновлены."
        : "Расход исправлен. Предыдущая запись осталась в истории."
  )
}

function refreshPlan() {
  store.chosen = store.mode = null
  go("transfer")
}

function go(id, message = "") {
  store.notice = message
  // Sample the moving pill itself, so a second click can reverse mid-flight.
  const marker = $(".pr-nav i")
  if (marker && !window.SochMotion?.reduced && !window.SochMotion?.keyboard) {
    const { left, width } = marker.getBoundingClientRect()
    if (width)
      store.navStart = {
        page: id,
        percent:
          (100 *
            (left -
              marker.parentElement.firstElementChild.getBoundingClientRect().left)) /
          width,
      }
  }
  if (location.hash === route(id)) mount(store.host, id)
  else location.hash = route(id)
}

function switchRole(i) {
  store.g.me = i
  store.chosen = store.mode = store.edit = null
  go(store.screen, "Вы смотрите пример как " + who(i) + ".")
}

function issueInvite() {
  if (store.g.me !== 0 || store.g.names.length >= 20) return
  store.g.invite = invitation(
    store.groups.indexOf(store.g),
    store.g.invite.version + 1,
    0,
    Math.min(10, 20 - store.g.names.length)
  )
  store.g.info.unshift("Создатель обновил приглашение.")
  go(store.screen, "Новая ссылка доступна всем участникам. Старая больше не работает.")
}

async function copyInvite(button) {
  if (
    !store.g.invite ||
    store.g.invite.expires <= Date.now() ||
    store.g.invite.uses >= store.g.invite.max
  )
    return go(store.screen)
  const input = $("input[name=link]")
  const status = $(".pr-invite [role=status]")
  status.textContent = ""
  button.disabled = true
  button.setAttribute("aria-busy", "true")
  let copied = false
  try {
    await navigator.clipboard.writeText(input.value)
    copied = true
  } catch {
    input.select()
    try {
      copied = document.execCommand("copy")
    } catch {
      /* The text stays selected. */
    }
  }
  button.disabled = false
  button.removeAttribute("aria-busy")
  button.toggleAttribute("data-copied", copied)
  button.querySelector(".pr-copy-label").textContent = copied
    ? "Скопировано"
    : "Скопируйте выделенный текст"
  status.textContent = copied
    ? "Ссылка скопирована."
    : "Не удалось скопировать автоматически. Скопируйте выделенный текст."
}

/** Every click in the prototype. */
export function onClick(e) {
  const button = e.target.closest("[data-pr]")
  if (!button) return
  const [command, arg] = button.dataset.pr.split(":")
  const i = +arg
  switch (command) {
    case "go":
      return go(arg)
    case "close":
      return $("dialog").close()
    case "profile":
      return modal(
        "Профиль",
        `<p>Посмотреть группу от лица участника</p>
        <div class="pr-rows">${store.g.names.map((_, i) => `<button type="button" class="pr-item" data-pr="as:${i}">${av(i)}<span class="pr-main">${member(i)}</span>${i === store.g.me ? icon("check") : ""}</button>`).join("")}</div>
        <div class="pr-actions">${btn("reset", "Сбросить пример", "pr-soft") + action("logout", "Выйти")}</div>`
      )
    case "reset":
      reset()
      return go("group")
    case "as":
      return switchRole(i)
    case "logout":
      reset()
      return go("welcome")
    case "register":
    case "login":
      store.authTab = command
      return go("auth")
    case "example":
      if (store.pendingInvite) {
        store.inviteState = "ready"
        store.pendingInvite = false
        return go("join")
      }
      store.g = store.groups[0]
      return go("group")
    case "eye": {
      const field = $("[name=secret]")
      const masked = field.type === "password"
      field.type = masked ? "text" : "password"
      button.innerHTML = icon(masked ? "eye-off" : "eye")
      button.title = masked ? "Скрыть пароль" : "Показать пароль"
      button.setAttribute("aria-label", button.title)
      return
    }
    case "switch-user":
    case "join-login":
      store.pendingInvite = true
      store.authTab = "login"
      return go("auth")
    case "accept": {
      if (store.inviteState !== "ready") return
      store.g = store.groups[0]
      const existing = store.g.names.indexOf(store.invitedName)
      if (existing < 0) {
        if (store.g.names.length >= 20) {
          store.inviteState = "full"
          return go("join")
        }
        if (store.g.invite.expires <= Date.now()) {
          store.inviteState = "expired"
          return go("join")
        }
        if (store.g.invite.uses >= store.g.invite.max) {
          store.inviteState = "spent"
          return go("join")
        }
        store.g.invite.uses++
        store.g.names.push(store.invitedName)
      }
      store.g.me = store.g.names.indexOf(store.invitedName)
      return go(
        "group",
        existing < 0
          ? "Вы вступили в группу. Предыдущие расходы остались без изменений."
          : "Вы уже состоите в группе."
      )
    }
    case "open":
      store.g = store.groups[i]
      return go("group")
    case "add-group":
      return modal(
        "Новая группа",
        `<form class="pr-form" data-form="new" novalidate><label class="pr-field">Название<input name="title" placeholder="Поездка в Питер" maxlength="80" required></label>${error}${submit("Создать группу")}</form>`
      )
    case "no-groups":
      store.emptyState = "none"
      return go("empty")
    case "state":
      store.emptyState = arg
      return go("empty")
    case "retry":
      return go("group", "Данные обновлены.")
    case "issue":
      if (store.g.me === 0 && store.g.names.length < 20)
        modal(
          "Перевыпустить ссылку?",
          `<div class="pr-form"><p>Старая ссылка перестанет работать. Действующие участники останутся в группе.</p>${btn("reissue", "Перевыпустить") + btn("close", "Назад", "pr-soft")}</div>`
        )
      return
    case "reissue":
      return issueInvite()
    case "copy":
      return copyInvite(button)
    case "move":
      store.chosen = store.state.plan[i]
      store.mode = null
      return go("transfer")
    case "custom-move":
      store.mode = "custom"
      return go("transfer")
    case "recommended":
      return refreshPlan()
    case "verify":
      return go("history", "Перевод найден. Повторная отметка не нужна.")
    case "detail":
      return modal(who(i), detailsOf(i), "detail:" + i)
    case "category":
      return modal(categories[i], rowsOfHistory(Infinity, i), "category:" + i)
    case "entry":
      return showEntry(i)
    case "more":
      store.feedLimit += 10
      return go("history")

    case "edit":
      if (canChange(store.g.logs[i]) && !store.g.logs[i].isTransfer) {
        store.edit = i
        go("expense")
      }
      return
    case "undo": {
      const t = store.g.logs[i]
      if (!canChange(t)) return
      return modal(
        t.isTransfer ? "Отменить отметку?" : "Отменить расход?",
        `<div class="pr-form"><strong>${t.isTransfer ? dir(t) : phrase(t.title)} · ${money(t.amount)}</strong>
          <p>Запись останется в истории. Уберём её из расчёта и обновим балансы.</p>${btn("cancel:" + i, "Отменить запись", "pr-danger") + btn("close", "Оставить как есть", "pr-soft")}</div>`
      )
    }
    case "cancel": {
      const t = store.g.logs[i]
      if (!canChange(t)) return
      t.void = t.isTransfer ? "Отменена отметка" : "Отменён"
      if (calculate(store.g).rows.some((r) => Math.abs(r.net) > LIMIT)) {
        delete t.void
        return modal("Не удалось отменить", warn(overflow))
      }
      store.g.info.unshift(
        "Отмена от " +
          who(store.g.me) +
          ". " +
          (t.isTransfer ? dir(t) : phrase(t.title)) +
          " · " +
          cash(t.amount)
      )
      store.changedEntry = t
      return go("history", "Запись отменена. Балансы обновлены.")
    }
  }
}

/** Every change of a field. */
export function change(e) {
  const target = e.target
  if (target.dataset.change === "invite") {
    store.inviteState = target.value
    go("join")
    $(".pr-field .sc-trigger")?.focus({ preventScroll: true })
    return
  }
  const form = target.form
  if (!form) return
  if (target.inputMode === "decimal" && target.value.includes(".")) {
    const caret = target.selectionStart
    target.value = target.value.replace(".", ",")
    if (caret !== null) target.setSelectionRange(caret, caret)
  }
  const hint = form.querySelector(".pr-error")
  if (hint) hint.hidden = true
  if (form.dataset.form === "expense") {
    if (target.name === "everyone")
      $$("[name=person]").forEach((p) => (p.checked = target.checked))
    if (
      target.name === "manual" &&
      target.value === "1" &&
      !$$("[name=part]").some((p) => p.value)
    ) {
      const ids = $$("[name=person]:checked").map((p) => +p.value)
      const shares = split(
        parse(form.elements.amount.value) || 0,
        ids,
        +form.elements.payer.value
      )
      $$("[name=part]").forEach((p, i) => (p.value = shares[i] ? number(shares[i]) : ""))
    }
    readExpense(form)
  } else if (form.dataset.form === "transfer") readTransfer(form)
}
