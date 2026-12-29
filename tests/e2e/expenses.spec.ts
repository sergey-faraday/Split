/** Expense form, corrections and voids. */
import { DINNER, expect, loseAnswers, loseRequests, test, TAXI } from "./support/people"
import { minskTrip, newPerson, newPeople, newGroup } from "./support/prepared"

test("the form explains every mistake and keeps what is typed", async ({ browser }) => {
  const sasha = await newPerson(browser, "Саша")
  const { page } = sasha
  const group = await newGroup("Дача", [sasha])
  await page.goto(`${group}/expenses/new`)
  const save = page.getByRole("button", { name: "Сохранить расход" })

  await save.click()
  await expect(page.getByText("Введите название расхода")).toBeVisible()
  await expect(page.getByText("Введите сумму")).toBeVisible()
  await expect(page.getByText("Выберите категорию")).toBeVisible()
  await expect(page.getByLabel("Сумма, ₽")).toBeFocused()

  await page.getByLabel("Название").fill("Дрова")
  await page.getByLabel("Сумма, ₽").fill("1500.50")
  await expect(page.getByLabel("Сумма, ₽")).toHaveValue("1500,50")
  await expect(page.getByText("В этой группе суммы без копеек")).toBeVisible()
  await page.getByLabel("Сумма, ₽").fill("1500")
  await page.getByLabel("Название").focus()
  await expect(page.getByLabel("Сумма, ₽")).toHaveValue("1\u00a0500")

  await page.getByLabel("Категория").selectOption({ label: "Покупки" })
  await page.getByText("Вручную", { exact: true }).click()
  await page.getByLabel("Доля, ₽: Саша").fill("1000")
  await save.click()
  await expect(page.getByText("Распределите ещё 500 ₽")).toBeVisible()
  await page.getByLabel("Доля, ₽: Саша").fill("1500")
  await save.click()
  await expect(page).toHaveURL(new RegExp(`${group}$`))
  await expect(page.getByRole("link", { name: /Дрова/ })).toContainText("1 500 ₽")
})

test("a wrong share is the one that is marked and focused", async ({ browser }) => {
  const { sasha, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/expenses/new`)
  const split = { Саша: "1000", Петя: "1000,5" }
  await sasha.fillExpense({ ...DINNER, amount: "2000", split })
  const save = page.getByRole("button", { name: "Сохранить расход" })
  const [right, wrong] = [
    page.getByLabel("Доля, ₽: Саша"),
    page.getByLabel("Доля, ₽: Петя"),
  ]
  const shares = page.getByRole("group", { name: /^Доли участников/ })

  await save.click()
  await expect(wrong).toBeFocused()
  await expect(page.locator("[aria-invalid=true]")).toHaveCount(1)
  await expect(wrong).toHaveAccessibleDescription(/В этой группе суммы без копеек/)
  await expect(page.getByText("Исправьте долю, и посчитаем остаток")).toBeVisible()
  await expect(page.getByText("Распределите ещё")).toHaveCount(0)

  await wrong.fill("900")
  await save.click()
  await expect(shares).toHaveAccessibleDescription(/Распределите ещё 100\s₽/)
  await expect(right).toBeFocused()
  await expect(page.locator("[aria-invalid=true]")).toHaveCount(0)
  await wrong.fill("1000")
  await save.click()
  await expect(page).toHaveURL(new RegExp(`${group}$`))
})

test("an equal split shows who gets the remainder", async ({ browser }) => {
  const { petya, group } = await minskTrip(browser)
  const { page } = petya
  await page.goto(`${group}/expenses/new`)
  await petya.fillExpense({
    title: "Кофе",
    amount: "100",
    category: "Еда",
    split: ["Саша", "Петя", "Дима"],
  })
  await expect(page.getByRole("checkbox", { name: /Петя/ })).toHaveAccessibleName(/34\s₽/)
  await expect(page.getByRole("checkbox", { name: /Саша/ })).toHaveAccessibleName(/33\s₽/)
  await expect(page.getByText("Доля на рубль больше: Петя.")).toBeVisible()
  // The payer is not among those who share: the remainder goes to the first of them.
  await page.getByLabel("Сумма, ₽").fill("101")
  await page.getByRole("checkbox", { name: /Петя/ }).click()
  await expect(page.getByRole("checkbox", { name: /Саша/ })).toHaveAccessibleName(/51\s₽/)
  await expect(page.getByText("Доля на рубль больше: Саша.")).toBeVisible()
  const everyone = page.getByRole("checkbox", { name: "Все участники" })
  await everyone.setChecked(true)
  await everyone.setChecked(false)
  await page.getByRole("button", { name: "Сохранить расход" }).click()
  await expect(page.getByText("Выберите, между кем делить расход")).toBeVisible()
})

test("a group with kopecks shows two digits everywhere", async ({ browser }) => {
  const sasha = await newPerson(browser, "Саша")
  const group = await sasha.createGroup("Офисные обеды", { kopecks: true })
  await sasha.addExpense(group, {
    title: "Обед",
    amount: "350,5",
    category: "Еда",
    split: ["Саша"],
  })
  const main = sasha.page.getByRole("main")
  await expect(main).toContainText("Общие расходы350,50 ₽")
  await expect(main).toContainText("0,00 ₽в расчёте")
  await expect(main).toContainText("У всех 0,00 ₽. Переводы больше не нужны.")
})

test("the creator corrects an expense, both versions stay in the history", async ({
  browser,
}) => {
  const { sasha, petya, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/expenses`)
  await page.getByRole("link", { name: /Такси/ }).click()
  await page.getByRole("link", { name: "Исправить" }).click()
  await expect(page.getByLabel("Сумма, ₽")).toHaveValue("1\u00a0500")
  await sasha.fillExpense({
    ...TAXI,
    amount: "1800",
    split: { Дима: "800", Петя: "1000" },
  })
  await page.getByRole("button", { name: "Сохранить исправление" }).click()

  await expect(page.getByText("Это исправленная запись")).toBeVisible()
  await page.getByRole("link", { name: "Что было раньше" }).click()
  await expect(page.getByText("Расход исправлен")).toBeVisible()
  await expect(page.getByRole("button", { name: "Отменить расход" })).toBeHidden()

  await petya.page.goto(`${group}/expenses?show=voided`)
  await expect(petya.page.getByRole("link", { name: /Такси/ })).toContainText("Исправлен")
  await petya.page.goto(group)
  await expect(petya.page.getByRole("main")).toContainText("Общие расходы13 800 ₽")
})

test("the payer voids an expense, a mere participant cannot", async ({ browser }) => {
  const [sasha, petya, dima] = await newPeople(browser, "Саша", "Петя", "Дима")
  // Петя is only the payer here: the group and the record are made by Саша.
  const group = await newGroup(
    "Поездка в Минск",
    [sasha, petya, dima],
    [
      {
        title: "Ужин",
        category: "food",
        payer: 2,
        author: 1,
        shares: { 1: 500, 3: 500 },
      },
      { title: "Такси", category: "transport", payer: 3, shares: { 1: 700 } },
    ]
  )
  await dima.page.goto(`${group}/expenses`)
  await dima.page.getByRole("link", { name: /Ужин/ }).click()
  await expect(dima.page.getByText("Исправить и отменить расход могут")).toBeVisible()
  await expect(dima.page.getByRole("link", { name: "Исправить" })).toBeHidden()
  const edit = await dima.page.goto(`${dima.page.url()}/edit`)
  expect(edit?.status()).toBe(404)

  const { page } = petya
  await page.goto(`${group}/expenses`)
  await page.getByRole("link", { name: /Ужин/ }).click()
  await expect(page.getByRole("link", { name: "Исправить" })).toBeVisible()
  const open = page.getByRole("button", { name: "Отменить расход" })
  await open.click()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(open).toBeFocused()
  await open.click()
  await page.getByRole("dialog").getByRole("button", { name: "Отменить расход" }).click()
  await expect(page.getByText("В расчёте эта запись не участвует")).toBeVisible()
  await page.goto(group)
  await expect(page.getByRole("main")).toContainText("Общие расходы700 ₽")
})

test("the history has filters and grows on demand", async ({ browser }) => {
  const sasha = await newPerson(browser, "Саша")
  const boards = Array.from({ length: 13 }, (_, i) => ({
    title: `Доски ${i + 1}`,
    category: "shopping" as const,
    payer: 1,
    shares: { 1: (i + 1) * 100 },
  }))
  const group = await newGroup("Стройка", [sasha], boards)
  const { page } = sasha
  await page.goto(`${group}/expenses`)
  const rows = page.getByRole("link", { name: /Доски/ })
  await expect(rows).toHaveCount(12)
  await page.getByRole("link", { name: "Показать ещё" }).click()
  await expect(rows).toHaveCount(13)
  await expect(page.getByRole("link", { name: /^Расходы 13/ }).first()).toBeVisible()

  // An address made up by hand shows the usual list, never an error.
  for (const show of ["constructor", "__proto__", "toString", "нет"]) {
    const response = await page.goto(`${group}/expenses?show=${show}&count=1e99`)
    expect(response?.status(), show).toBe(200)
    await expect(rows).toHaveCount(12)
  }

  await page.goto(`${group}/explain`)
  await expect(rows).toHaveCount(12)
  await expect(page.getByRole("main")).toContainText("9 100 ₽")
  await page.getByRole("link", { name: "Показать ещё" }).click()
  await expect(rows).toHaveCount(13)
})

test("an expense that has not reached the server is saved once by the check", async ({
  browser,
}) => {
  const { sasha, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/expenses/new`)
  await sasha.fillExpense({ ...DINNER, title: "Завтрак", amount: "900" })
  await loseRequests(sasha)
  await page.getByRole("button", { name: "Сохранить расход" }).click()
  await expect(page.getByText("Не удалось подтвердить сохранение")).toBeVisible()

  const tab = await page.context().newPage()
  await tab.goto(group)
  await expect(tab.getByRole("main")).toContainText("Общие расходы13 500 ₽")
  await page.unrouteAll()
  await page.getByRole("button", { name: "Проверить" }).click()
  await expect(page).toHaveURL(new RegExp(`${group}$`))
  await expect(page.getByRole("link", { name: /Завтрак/ })).toHaveCount(1)
  await expect(page.getByRole("main")).toContainText("Общие расходы14 400 ₽")
  await expect(page.getByRole("link", { name: "Вся история: 4 операции" })).toBeVisible()
})

test("an expense with a lost answer is frozen, checked and saved once", async ({
  browser,
}) => {
  const { sasha, petya, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/expenses/new`)
  await sasha.fillExpense({ ...DINNER, title: "Завтрак", amount: "900" })
  await loseAnswers(sasha)
  await page.getByRole("button", { name: "Сохранить расход" }).click()
  await expect(page.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  await expect(page.getByText("появился ли расход в истории группы")).toBeVisible()
  await expect(page.getByLabel("Название")).toBeDisabled()
  await expect(page.getByLabel("Плательщик")).toBeDisabled()
  await expect(page.getByLabel("Название")).toHaveValue("Завтрак")

  // The server has not looked for the record, so the form must not say that nothing is saved.
  await page.unrouteAll()
  const tab = await sasha.replaceBy(petya)
  await page.getByRole("button", { name: "Проверить" }).click()
  await expect(page.getByText("Не удалось проверить запись")).toBeVisible()
  await expect(page.getByText("Ничего не сохранено")).toBeHidden()
  await expect(page.getByLabel("Название")).toBeDisabled()
  await tab.getByRole("button", { name: "Выйти" }).click()
  await expect(tab).toHaveURL(/\/$/)
  await tab.goto("/login")
  await sasha.signIn(tab)
  await expect(tab).toHaveURL(/\/groups$/)

  await page.getByRole("button", { name: "Проверить" }).click()
  await expect(page).toHaveURL(new RegExp(`${group}$`))
  await expect(page.getByRole("link", { name: /Завтрак/ })).toHaveCount(1)
  await expect(page.getByRole("main")).toContainText("Общие расходы14 400 ₽")
})
