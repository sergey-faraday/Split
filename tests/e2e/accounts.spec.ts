/** Accounts, invites and access of people from outside. */
import { DINNER, expect, loseAnswers, PASSWORD, Person, test } from "./support/people"
import { minskTrip, newPerson, newPeople, newGroup } from "./support/prepared"

test("a visitor returns to the requested page after signing in", async ({ browser }) => {
  const sasha = await newPerson(browser, "Саша")
  const boards = Array.from({ length: 13 }, (_, i) => ({
    title: `Доски ${i + 1}`,
    category: "shopping" as const,
    payer: 1,
    shares: { 1: 100 },
  }))
  const group = await newGroup("Дача", [sasha], boards)
  const { page } = sasha
  await page.goto("/groups")
  await page.getByRole("button", { name: "Выйти" }).click()
  await expect(
    page.getByRole("heading", { name: "Общие траты. Ясный итог." })
  ).toBeVisible()

  await page.goto(`${group}/expenses?show=expenses&count=24`)
  await expect(page).toHaveURL(/\/login\?next=/)
  await page.getByLabel("Почта").fill(sasha.email)
  const password = page.getByRole("textbox", { name: "Пароль" })
  await password.fill("неверный пароль")
  await password.press("Enter")
  await expect(page.getByText("Почта и пароль не подходят друг к другу")).toBeVisible()
  await expect(page.getByLabel("Почта")).toHaveValue(sasha.email)
  await password.fill(PASSWORD)
  await page.getByRole("button", { name: "Войти" }).click()
  await expect(page).toHaveURL(new RegExp(`${group}/expenses\\?show=expenses&count=24$`))
  // The first part of the list is 12 records, so the parameter works and is not only kept.
  await expect(page.getByRole("link", { name: /Доски/ })).toHaveCount(13)
})

test("registration names every wrong field", async ({ browser }) => {
  const page = await (await browser.newContext()).newPage()
  await page.goto("/register")
  await page.getByLabel("Почта").fill("не почта")
  await page.getByRole("textbox", { name: "Пароль" }).fill("коротко")
  await page.getByRole("button", { name: "Зарегистрироваться" }).click()
  await expect(page.getByText("Введите имя")).toBeVisible()
  await expect(page.getByText("Введите почту целиком")).toBeVisible()
  await expect(page.getByText("Пароль короче 15 знаков")).toBeVisible()
  await expect(page.getByLabel("Имя")).toBeFocused()
  await expect(page.getByLabel("Почта")).toHaveValue("не почта")
})

test("an invite leads through registration into the group and leaks nothing", async ({
  browser,
}) => {
  const sasha = await newPerson(browser, "Саша")
  const group = await newGroup("Секретная поездка", [sasha])
  const link = await sasha.inviteLink(group)

  const oleg = await Person.stranger(browser, "Олег")
  const { page } = oleg
  const requests: string[] = []
  page.on("request", (request) => requests.push(request.url()))
  await page.goto(link)
  await expect(page.getByText("Вас пригласили в группу")).toBeVisible()
  await expect(page).toHaveURL(/\/join\?invite=[\w-]{36}$/)
  const token = link.split("#")[1]!
  expect(requests.filter((url) => url.split("#")[0]!.includes(token))).toEqual([])
  const html = await page.content()
  for (const secret of ["Секретная", "Саша", token]) expect(html).not.toContain(secret)

  const { pathname, search } = new URL(page.url())
  await page.getByRole("main").getByRole("link", { name: "Зарегистрироваться" }).click()
  await expect(page).toHaveURL(/\/register\?/)
  expect(new URL(page.url()).searchParams.get("next")).toBe(pathname + search)
  await oleg.register()
  await expect(page.getByText("Вы вошли как Олег")).toBeVisible()
  await expect(page.getByRole("main")).not.toContainText("Секретная")
  await page.getByRole("button", { name: "Вступить в группу" }).click()
  await expect(page.getByRole("heading", { name: "Секретная поездка" })).toBeVisible()

  await page.goto(link)
  await expect(page).toHaveURL(new RegExp(`${group}$`))
})

test("two invites in two tabs do not mix, a member's link does not block the next", async ({
  browser,
}) => {
  const [sasha, eva, oleg] = await newPeople(browser, "Саша", "Ева", "Олег")
  const dacha = await newGroup("Дача", [sasha])
  const sea = await newGroup("Море", [eva])
  const [toDacha, toSea] = [await sasha.inviteLink(dacha), await eva.inviteLink(sea)]

  const first = oleg.page
  await first.goto(toDacha)
  await expect(first.getByText("Приглашение действует")).toBeVisible()
  const second = await first.context().newPage()
  await second.goto(toSea)
  await expect(second.getByText("Приглашение действует")).toBeVisible()

  await first.getByRole("button", { name: "Вступить в группу" }).click()
  await expect(first.getByText("открыто другое приглашение")).toBeVisible()
  await first.goto("/groups")
  await expect(first.getByText("Групп пока нет")).toBeVisible()

  await oleg.join(toDacha)
  await expect(first).toHaveURL(new RegExp(`${dacha}$`))
  // The link of the own group, and then a new one in the same tab.
  await first.goto(toDacha)
  await expect(first).toHaveURL(new RegExp(`${dacha}$`))
  await oleg.join(toSea)
  await expect(first).toHaveURL(new RegExp(`${sea}$`))
})

test("one invite in two tabs: the second one leads to the group as well", async ({
  browser,
}) => {
  const [sasha, oleg, ira] = await newPeople(browser, "Саша", "Олег", "Ира")
  const group = await newGroup("Дача", [sasha])
  const link = await sasha.inviteLink(group)
  const openTwice = async ({ page }: Person) => {
    const tabs = [page, await page.context().newPage()] as const
    for (const tab of tabs) {
      await tab.goto(link)
      await expect(tab.getByText("Приглашение действует")).toBeVisible()
    }
    return tabs
  }
  for (const tab of await openTwice(oleg)) {
    await tab.getByRole("button", { name: "Вступить в группу" }).click()
    await expect(tab).toHaveURL(new RegExp(`${group}$`))
  }

  const [first, second] = await openTwice(ira)
  await first.getByRole("button", { name: "Не сейчас" }).click()
  await expect(first).toHaveURL(/\/groups$/)
  await second.getByRole("button", { name: "Вступить в группу" }).click()
  await expect(second.getByText("проверьте «Мои группы»")).toBeVisible()
})

test("a new group with a lost answer says where to look", async ({ browser }) => {
  const [ira, oleg] = await newPeople(browser, "Ира", "Олег")
  const { page } = ira
  await page.goto("/groups/new")
  await page.getByLabel("Название группы").fill("Дача")
  await loseAnswers(ira, "**/groups/new")
  await page.getByRole("button", { name: "Создать группу" }).click()
  await expect(page.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  await expect(page.getByRole("link", { name: "Отмена" })).toHaveCount(0)
  await page.unrouteAll()

  await ira.replaceBy(oleg)
  await page.getByRole("button", { name: "Проверить" }).click()
  await expect(page.getByText("Не удалось проверить запись")).toBeVisible()
  await expect(page.getByText("появилась ли группа в списке")).toBeVisible()
  await expect(page.getByText("откройте историю")).toHaveCount(0)
  await page.getByRole("link", { name: "Уйти без проверки" }).click()
  await expect(page).toHaveURL(/\/groups$/)
})

test("signing in from an invite leads to that invite or asks to open it again", async ({
  browser,
}) => {
  const [sasha, eva, oleg] = await newPeople(browser, "Саша", "Ева", "Олег")
  const toDacha = await sasha.inviteLink(await newGroup("Дача", [sasha]))
  const toSea = await eva.inviteLink(await newGroup("Море", [eva]))

  const context = await browser.newContext()
  const first = await context.newPage()
  await first.goto(toDacha)
  await expect(first.getByText("Вас пригласили в группу")).toBeVisible()
  const second = await context.newPage()
  await second.goto(toSea)
  await expect(second.getByText("Вас пригласили в группу")).toBeVisible()

  await first.getByRole("link", { name: "Войти" }).last().click()
  await oleg.signIn(first)
  await expect(first.getByText("Откройте приглашение ещё раз")).toBeVisible()
  await expect(first.getByRole("button", { name: "Вступить в группу" })).toHaveCount(0)
  await first.goto(toDacha)
  await first.getByRole("button", { name: "Вступить в группу" }).click()
  await expect(first.getByRole("heading", { name: "Дача" })).toBeVisible()
})

test("a tab keeps its invite through a reload and a change of account", async ({
  browser,
}) => {
  const [sasha, eva, ira, oleg] = await newPeople(browser, "Саша", "Ева", "Ира", "Олег")
  const toDacha = await sasha.inviteLink(await newGroup("Дача", [sasha]))
  const sea = await newGroup("Море", [eva])
  const toSea = await eva.inviteLink(sea)

  const { page } = ira
  await page.goto(toDacha)
  await expect(page.getByText("Приглашение действует")).toBeVisible()
  const address = page.url()
  await page.reload()
  await expect(page.getByText("Приглашение действует")).toBeVisible()

  const second = await page.context().newPage()
  await second.goto(toSea)
  await expect(second.getByText("Приглашение действует")).toBeVisible()
  const isAsked = async () => {
    await expect(page.getByText("Откройте приглашение ещё раз")).toBeVisible()
    await expect(page.getByRole("button", { name: "Вступить в группу" })).toHaveCount(0)
    await expect(page.getByRole("link", { name: "Войти" })).toHaveCount(0)
    expect(page.url()).toBe(address)
  }
  await page.getByRole("button", { name: "Не вы?" }).click()
  await isAsked()
  await page.reload()
  await isAsked()
  const { pathname, search } = new URL(address)
  await page.goto(`/login?next=${encodeURIComponent(pathname + search)}`)
  await oleg.signIn(page)
  await isAsked()

  // The link itself still works, in the same tab as well.
  await page.goto(toDacha)
  await page.getByRole("button", { name: "Вступить в группу" }).click()
  await expect(page.getByRole("heading", { name: "Дача" })).toBeVisible()
  await eva.page.goto(`${sea}/members`)
  await expect(eva.page.getByRole("main")).not.toContainText("Олег")
})

test("an old sign-out button does not sign the next person out", async ({ browser }) => {
  const [ira, oleg] = await newPeople(browser, "Ира", "Олег")
  await ira.page.goto("/groups")
  const tab = await ira.replaceBy(oleg)
  await ira.page.getByRole("button", { name: "Выйти" }).click()
  await expect(ira.page.getByText("вошли в другую учётную запись")).toBeVisible()
  await tab.reload()
  await expect(tab).toHaveURL(/\/groups$/)
})

test("a form of one person does not save on behalf of another", async ({ browser }) => {
  const { sasha, petya, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/expenses/new`)
  await sasha.fillExpense({ ...DINNER, title: "Чужой завтрак" })

  await sasha.replaceBy(petya)

  await page.getByRole("button", { name: "Сохранить расход" }).click()
  await expect(page.getByText("вошли в другую учётную запись")).toBeVisible()
  await expect(page.getByLabel("Название")).toHaveValue("Чужой завтрак")
  await petya.page.goto(`${group}/expenses`)
  await expect(petya.page.getByText("Чужой завтрак")).toHaveCount(0)
})

test("people with the same name are told apart everywhere", async ({ browser }) => {
  const [sasha, petya, other] = await newPeople(browser, "Саша", "Петя", "Петя")
  const group = await newGroup("Дача", [sasha, petya, other])
  const { page } = sasha
  await page.goto(`${group}/expenses/new`)
  const payers = page.getByLabel("Плательщик").locator("option")
  await expect(payers).toHaveText([/Саша/, "Петя\u00a0№2", "Петя\u00a0№3"])
  await sasha.addExpense(group, {
    title: "Мясо",
    amount: "900",
    category: "Еда",
    payer: "Петя\u00a0№3",
    split: ["Саша", "Петя\u00a0№2"],
  })
  const main = page.getByRole("main")
  await expect(main).toContainText("Петя\u00a0№3")
  await page.goto(`${group}/members`)
  await expect(main).toContainText("Петя\u00a0№2")
  await other.page.goto(group)
  await expect(other.page.getByRole("main")).toContainText("Вам должны900 ₽")
})

test("a reissued link replaces the old one", async ({ browser }) => {
  const [sasha, oleg] = await newPeople(browser, "Саша", "Олег")
  const group = await newGroup("Дача", [sasha])
  const old = await sasha.inviteLink(group)
  await sasha.page.getByRole("button", { name: "Перевыпустить ссылку" }).click()
  await sasha.page
    .getByRole("dialog")
    .getByRole("button", { name: "Перевыпустить", exact: true })
    .click()
  await expect(
    sasha.page.getByRole("textbox", { name: "Ссылка-приглашение" })
  ).not.toHaveValue(old)

  await oleg.page.goto(old)
  await expect(oleg.page.getByText("Ссылка больше не действует")).toBeVisible()
  await oleg.page.goto(await sasha.inviteLink(group))
  await expect(oleg.page.getByText("Приглашение действует")).toBeVisible()
  await oleg.page.getByRole("button", { name: "Не сейчас" }).click()
  await expect(oleg.page.getByText("Групп пока нет")).toBeVisible()
})

test("outsiders get the same 404 for a foreign and for a missing group", async ({
  browser,
}) => {
  const { sasha, group } = await minskTrip(browser)
  await sasha.page.goto(`${group}/expenses`)
  const expense = await sasha.page
    .getByRole("link", { name: /Ужин/ })
    .getAttribute("href")
  const eva = await newPerson(browser, "Ева")
  const missing = `/g/${crypto.randomUUID()}`
  const pages = [
    "",
    "/expenses",
    "/balances",
    "/categories",
    "/members",
    "/explain",
    "/expenses/new",
  ]
  for (const path of [
    ...pages.map((page) => group + page),
    expense!,
    `${expense}/edit`,
    missing,
    "/g/1",
  ]) {
    const response = await eva.page.goto(path)
    expect(response?.status(), path).toBe(404)
    const body = await response!.text()
    for (const secret of ["Минск", "Саша", "Ужин", "13 500", "13\u00a0500"]) {
      expect(body, path).not.toContain(secret)
    }
    await expect(
      eva.page.getByRole("heading", { name: "Страница не найдена" })
    ).toBeVisible()
  }
})
