/**
 * Screens around the group: first visit, sign-in, invitation, list of groups and members.
 *
 * @module prototype/entry
 */
import {
  action,
  av,
  blank,
  btn,
  disc,
  error,
  flower,
  icon,
  member,
  page,
  phrase,
  round,
  submit,
  warn,
  who,
} from "./parts.js"
import { esc, membersCount, money, role, tone } from "./format.js"
import { calculate } from "./calculate.js"
import { store } from "./store.js"

/** The first screen for a visitor. */
export function splash() {
  return `<div class="pr-welcome${store.firstWelcome ? " pr-intro" : ""}">
      <div><h2>Общие траты<span>.</span><br>Ясный итог<span>.</span></h2>
      <p>Записывайте расходы вместе. В конце поездки увидите, кто кому сколько должен.</p>
      ${btn("register", "Создать группу " + icon("arrow-right"), "pr-dark")} ${action("example", "Открыть пример")}</div>
      <div class="pr-tile">${flower()}<div class="pr-ticket"><img src="assets/sochtemsya-mark.svg" alt=""><strong>Минск</strong><hr>${[
        ["Ужин", 600000],
        ["Билеты", 600000],
        ["Такси", 150000],
      ]
        .map(([name, n]) => `<div>${name} ${money(n)}</div>`)
        .join("")}<hr><b>Всего ${money(1350000)}</b></div></div>
    </div>`
}

/** Sign-in and registration. */
export function auth() {
  const newUser = store.authTab === "register"
  return page(
    newUser ? "Регистрация" : "Вход",
    `<form class="pr-form" data-form="auth" novalidate autocomplete="off">
      ${warn("Демонстрация. Введите вымышленные данные. Они не отправляются на сервер.")}
      ${newUser ? '<label class="pr-field">Ваше имя<input name="nick" maxlength="40" placeholder="Аня" required></label>' : ""}
      <label class="pr-field">Почта<input name="mail" inputmode="email" type="email" placeholder="name@example.test" required></label>
      <div class="pr-field"><label for="pr-password">Пароль</label><span class="pr-inputline"><input id="pr-password" name="secret" aria-describedby="pr-pass-hint" type="password" autocomplete="new-password" maxlength="128" required>${round("eye", "eye", "Показать пароль")}</span><small id="pr-pass-hint">Минимум 15 символов</small></div>
      ${error}${submit(newUser ? "Зарегистрироваться" : "Войти")}
      ${btn(newUser ? "login" : "register", newUser ? "Уже есть аккаунт" : "Зарегистрироваться", "pr-soft pr-wide")}
      ${action("example", "Войти в демо без пароля")}
    </form>`,
    "welcome"
  )
}

/** The page of an invitation in all its states. */
export function join() {
  const types = {
    ready: "Активно",
    guest: "Без входа",
    expired: "Истекло",
    revoked: "Отозвано",
    spent: "Исчерпано",
    full: "Нет мест",
  }
  const desc = {
    expired: "Срок действия ссылки истёк.",
    revoked: "Создатель отозвал ссылку.",
    spent: "Все места по этой ссылке заняты.",
    full: "В группе уже 20 участников.",
  }
  const bad = !!desc[store.inviteState],
    guest = store.inviteState === "guest"
  return page(
    "Приглашение",
    `<div class="pr-form">
      <label class="pr-field">Состояние ссылки<select data-change="invite">${Object.entries(
        types
      )
        .map(
          ([k, v]) =>
            `<option value="${k}" ${k === store.inviteState ? "selected" : ""}>${v}</option>`
        )
        .join("")}</select></label>
      ${blank(bad ? "lock" : "user-plus", bad ? "Вступить не получится" : "Вас пригласили в группу", bad ? desc[store.inviteState] + (store.inviteState === "full" ? " Обратитесь к создателю." : " Попросите новую ссылку.") : guest ? "Войдите или зарегистрируйтесь. Вы сможете подтвердить вступление после входа." : "Вы вошли как " + esc(store.invitedName) + ". Участники увидят ваше имя. Прошлые расходы на вас не разделятся.", bad ? btn("go:groups", "Мои группы") : guest ? btn("join-login", "Войти") : btn("accept", "Вступить") + action("switch-user", "Не вы?"))}
    </div>`,
    "welcome"
  )
}

/** Groups of the person with the result of each. */
export function groupList() {
  return `<div class="pr-page pr-groups"><div class="pr-pagehead"><h2>Мои группы</h2>${btn("add-group", icon("plus") + "Создать", "pr-small")}</div>
      <div class="pr-rows">${store.groups
        .map((item, i) => {
          const r = calculate(item).rows[item.me]
          return `<button type="button" class="pr-item" data-pr="open:${i}">${disc(item.symbol, i % 6)}
          <span class="pr-main"><strong>${phrase(item.title)}</strong><small>${membersCount(item.names.length)}</small></span>
          <span class="pr-end ${tone(r.net)}"><b>${money(r.net, true)}</b><small>${role(r.net)}</small></span>${icon("chevron-right", 17)}</button>`
        })
        .join("")}</div>${action("no-groups", "Показать пустой список")}</div>`
}

/** Empty states, waiting and errors. */
export function states() {
  const list = {
    new: [
      "Новая группа",
      "receipt",
      "Пока нет расходов",
      "Добавьте первый расход и выберите, кто его разделит.",
      "go:expense",
      "Добавить расход",
    ],
    done: [
      "Все в расчёте",
      "circle-check",
      "Все в расчёте",
      "Балансы равны нулю. Ничего переводить не нужно.",
      "go:history",
      "Посмотреть историю",
    ],
    none: [
      "Нет групп",
      "users",
      "Создайте первую группу",
      "Или откройте ссылку, которой с вами поделились друзья.",
      "add-group",
      "Создать группу",
    ],
    denied: [
      "Нет прав",
      "lock",
      "Группа недоступна",
      "Проверьте, под каким именем вы вошли, или попросите приглашение.",
      "go:groups",
      "Мои группы",
    ],
    error: [
      "Нет сети",
      "circle-alert",
      "Не удалось загрузить данные",
      "Проверьте соединение и попробуйте ещё раз.",
      "retry",
      "Повторить",
    ],
    loading: [
      "Загрузка",
      "loader-circle",
      "Обновляем расчёты",
      "Загружаем расходы и переводы группы.",
      "go:group",
      "Вернуться в группу",
    ],
  }
  const [, sym, title, copy, act, label] = list[store.emptyState]
  return `<div class="pr-page"><div class="pr-actions" role="group" aria-label="Состояния">${Object.entries(
    list
  )
    .map(([k, [name]]) =>
      btn(
        "state:" + k,
        name,
        "pr-small " + (store.emptyState === k ? "pr-dark" : "pr-soft"),
        'aria-pressed="' + (store.emptyState === k) + '"'
      )
    )
    .join("")}</div>
      <div role="status">${blank(sym, title, copy, btn(act, label))}</div></div>`
}

/** The invitation link with its limits. */
export function inviteBlock() {
  const invite = store.g.invite
  if (store.g.names.length >= 20)
    return warn("Группа заполнена. Пригласить новых участников нельзя.")
  const active = invite.expires > Date.now() && invite.uses < invite.max
  const until = new Date(invite.expires).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
  return `<section class="pr-invite"><h3>Ссылка-приглашение</h3>
      ${
        active
          ? `<p>По ссылке можно вступить в группу и увидеть общие расходы. Делитесь ею только с теми, кого хотите пригласить.</p>
        <label class="pr-field">Ссылка для вступления<input type="text" name="link" value="${esc(invite.url)}" readonly></label>
        ${btn("copy", `<span class="pr-copy-icon" aria-hidden="true">${icon("copy")}${icon("check")}</span><span class="pr-copy-label">Скопировать</span>`, "pr-dark pr-wide")}
        <span class="pr-sr" role="status"></span>`
          : warn("Ссылка больше не действует. Для новых приглашений понадобится другая.")
      }
      <p>Срок ${phrase("до " + until)}<br>Вступлений: ${invite.uses} из ${invite.max}</p>
      ${store.g.me === 0 ? btn("issue", icon("link") + "Перевыпустить", "pr-text") : "<small>Перевыпустить ссылку может только создатель группы.</small>"}</section>`
}

/** Members of the group. */
export function roster() {
  return page(
    "Участники",
    `<p>${phrase(store.g.title)} · ${store.g.names.length} из 20</p>
      ${inviteBlock()}
      <div class="pr-rows">${store.g.names.map((n, i) => `<div class="pr-item">${av(i)}<span class="pr-main"><strong>${member(i)}</strong><small>${i ? "Участник" : "Создатель"}</small></span>${i === store.g.me ? "" : btn("as:" + i, "Выбрать", "pr-soft pr-small", 'aria-label="Показать как ' + who(i) + '"')}</div>`).join("")}</div>`
  )
}
