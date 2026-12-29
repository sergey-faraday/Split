/** Transfer dialog in unusual situations: other amounts, a stale plan, a lost connection. */
import { expect, loseAnswers, loseRequests, test, type Person } from "./support/people"
import { minskTrip, newPeople, newGroup } from "./support/prepared"

/** Opens the dialog of the recommended transfer. */
async function openDialog({ page }: Person, group: string) {
  await page.goto(group)
  await page.getByRole("button", { name: /^Отметить перевод/ }).click()
  return page.getByRole("dialog")
}

test("a different amount is a fact, an excess is explained", async ({ browser }) => {
  const { petya, dima, group } = await minskTrip(browser)
  const dialog = await openDialog(dima, group)
  const amount = dialog.getByLabel("Сумма перевода, ₽")

  await amount.fill("")
  await dialog.getByRole("button", { name: "Отметить перевод" }).click()
  await expect(dialog.getByText("Введите сумму")).toBeVisible()
  await expect(amount).toBeFocused()

  await amount.fill("2500")
  await expect(dialog.getByText("Это на 500 ₽ больше долга")).toBeVisible()
  await expect(
    dialog.getByRole("button", { name: "Всё равно отметить: 2 500 ₽" })
  ).toBeVisible()

  await amount.fill("1500")
  await dialog
    .getByRole("button", { name: "Записать фактический перевод: 1 500 ₽" })
    .click()
  await expect(dima.page.getByRole("main")).toContainText("Вам нужно вернуть500 ₽")

  await petya.page.goto(`${group}/expenses?show=transfers`)
  await petya.page.getByRole("button", { name: /Отменить отметку/ }).click()
  await petya.page
    .getByRole("dialog")
    .getByRole("button", { name: "Отменить отметку" })
    .click()
  await expect(petya.page.getByText("Отменён", { exact: true })).toBeVisible()
  await petya.page.goto(group)
  await expect(petya.page.getByRole("main")).toContainText("Вам должны2 000 ₽")
})

test("a stale plan saves nothing and offers the current row", async ({ browser }) => {
  const { petya, dima, group } = await minskTrip(browser)
  const stale = await openDialog(dima, group)

  const other = await openDialog(petya, group)
  await other.getByLabel("Сумма перевода, ₽").fill("1500")
  await other.getByRole("button", { name: /Записать фактический/ }).click()
  await expect(other).toBeHidden()

  await stale.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
  await expect(stale.getByText("План изменился: теперь Дима → Петя 500 ₽")).toBeVisible()
  await expect(stale.getByText("Ничего не сохранено")).toBeVisible()
  await stale.getByRole("button", { name: "Отметить по рекомендации: 500 ₽" }).click()
  await expect(dima.page.getByRole("main")).toContainText("Все в расчёте")
  await expect(
    dima.page.getByRole("link", { name: "Вся история: 5 операций" })
  ).toBeVisible()
})

test("a mark that has not reached the server is saved once by the check", async ({
  browser,
}) => {
  const { petya, dima, group } = await minskTrip(browser)
  const { page } = dima
  const dialog = await openDialog(dima, group)
  await loseRequests(dima)
  await dialog.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
  await expect(dialog.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  await petya.page.goto(group)
  await expect(petya.page.getByRole("main")).toContainText("Вам должны2 000 ₽")

  await page.unrouteAll()
  await dialog.getByRole("button", { name: "Проверить" }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("main")).toContainText("Все в расчёте")
  await expect(page.getByRole("link", { name: "Вся история: 4 операции" })).toBeVisible()
})

test("a lost answer is checked without a second record", async ({ browser }) => {
  const { dima, group } = await minskTrip(browser)
  const { page } = dima
  const dialog = await openDialog(dima, group)

  await loseAnswers(dima)
  await dialog.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
  await expect(dialog.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  await page.unrouteAll()
  await dialog.getByRole("button", { name: "Проверить" }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("link", { name: "Вся история: 4 операции" })).toBeVisible()
})

test("after a lost answer the form shows exactly what may have been saved", async ({
  browser,
}) => {
  const { petya, dima, group } = await minskTrip(browser)
  const { page } = dima
  const dialog = await openDialog(dima, group)
  const other = await openDialog(petya, group)
  await other.getByLabel("Сумма перевода, ₽").fill("1500")
  await other.getByRole("button", { name: /Записать фактический/ }).click()
  await expect(other).toBeHidden()

  await dialog.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
  await expect(dialog.getByText("План изменился")).toBeVisible()
  await loseAnswers(dima)
  await dialog.getByRole("button", { name: "Отметить по рекомендации: 500 ₽" }).click()
  await expect(dialog.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  const amount = dialog.getByLabel("Сумма перевода, ₽")
  await expect(amount).toHaveValue("500")
  await expect(amount).not.toBeEditable()

  // The transfer is saved, so the page has no recommendation any more. The form is still there.
  await dialog.getByRole("button", { name: "Отмена" }).click()
  await expect(page.getByRole("main")).toContainText("Все в расчёте")
  await page.unrouteAll()
  await page.getByRole("button", { name: "Отметить другой перевод" }).click()
  await expect(amount).toHaveValue("500")
  await dialog.getByRole("button", { name: "Проверить" }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("link", { name: "Вся история: 5 операций" })).toBeVisible()
})

test("a confirmed second transfer is still called the second one when the answer is lost", async ({
  browser,
}) => {
  const { petya, dima, group } = await minskTrip(browser)
  const [mine, other] = [await openDialog(dima, group), await openDialog(petya, group)]
  for (const dialog of [other, mine]) {
    await dialog.getByLabel("Сумма перевода, ₽").fill("500")
    await dialog.getByRole("button", { name: /Записать фактический/ }).click()
  }
  await expect(other).toBeHidden()

  await loseAnswers(dima)
  await mine.getByRole("button", { name: "Записать ещё один такой же" }).click()
  await expect(mine.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  await expect(mine.getByText("Ещё один такой же перевод")).toBeVisible()
  await expect(mine.getByText(/По рекомендации/)).toHaveCount(0)
  await dima.page.unrouteAll()
  await mine.getByRole("button", { name: "Проверить" }).click()
  await expect(mine).toBeHidden()
  await expect(dima.page.getByRole("main")).toContainText("Вам нужно вернуть1 000 ₽")
  await expect(
    dima.page.getByRole("link", { name: "Вся история: 5 операций" })
  ).toBeVisible()
})

test("an unknown result stays unknown when somebody else has signed in", async ({
  browser,
}) => {
  const { petya, dima, group } = await minskTrip(browser)
  const { page } = dima
  const dialog = await openDialog(dima, group)
  await loseAnswers(dima)
  await dialog.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
  await expect(dialog.getByText("Не удалось подтвердить сохранение")).toBeVisible()
  await page.unrouteAll()

  const tab = await dima.replaceBy(petya)
  await dialog.getByRole("button", { name: "Проверить" }).click()
  await expect(dialog.getByText("Не удалось проверить запись")).toBeVisible()
  await expect(dialog.getByText("Ничего не сохранено")).toBeHidden()
  await expect(dialog.getByLabel("Сумма перевода, ₽")).not.toBeEditable()

  await tab.getByRole("button", { name: "Выйти" }).click()
  await expect(tab).toHaveURL(/\/$/)
  await tab.goto("/login")
  await dima.signIn(tab)
  await expect(tab).toHaveURL(/\/groups$/)
  await dialog.getByRole("button", { name: "Проверить" }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("link", { name: "Вся история: 4 операции" })).toBeVisible()
})

test("the fields are frozen until the answer", async ({ browser }) => {
  const { dima, group } = await minskTrip(browser)
  const { page } = dima
  const dialog = await openDialog(dima, group)
  let release = () => {}
  const answer = new Promise<void>((resolve) => (release = resolve))
  await page.route("**/g/**", async (route) => {
    if (route.request().method() === "POST") await answer
    await route.fallback()
  })
  await dialog.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
  await expect(dialog.getByLabel("Сумма перевода, ₽")).not.toBeEditable()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeVisible()
  release()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("main")).toContainText("Все в расчёте")
})

test("both sides mark the same money: the second one is asked", async ({ browser }) => {
  const { petya, dima, group } = await minskTrip(browser)
  const [his, hers] = [await openDialog(dima, group), await openDialog(petya, group)]
  for (const dialog of [his, hers]) {
    await dialog.getByLabel("Сумма перевода, ₽").fill("700")
  }
  const press = (dialog: typeof his) =>
    dialog.getByRole("button", { name: "Записать фактический перевод: 700 ₽" }).click()
  await press(his)
  await expect(his).toBeHidden()

  await press(hers)
  await expect(hers.getByText("Такой перевод уже отмечен")).toBeVisible()
  await expect(hers).toContainText("Отметка: Дима")
  await hers.getByRole("button", { name: "Это тот же перевод" }).click()
  await expect(petya.page.getByRole("main")).toContainText("Вам должны1 300 ₽")

  // Now the mark is on the page: a second transfer of the same sum is recorded at once.
  await petya.page.getByRole("button", { name: /^Отметить перевод/ }).click()
  await hers.getByLabel("Сумма перевода, ₽").fill("700")
  await expect(hers.getByText("Такой перевод уже отмечен")).toBeVisible()
  await press(hers)
  await expect(hers).toBeHidden()
  await expect(petya.page.getByRole("main")).toContainText("Вам должны600 ₽")
})

test("a second transfer above the limit does not go round in circles", async ({
  browser,
}) => {
  const [sasha, petya] = await newPeople(browser, "Саша", "Петя")
  const group = await newGroup(
    "Дача",
    [sasha, petya],
    ["Дом", "Участок"].map((title) => ({
      title,
      category: "shopping",
      payer: 1,
      shares: { 2: 6_000_000 },
    }))
  )
  const [first, second] = [await openDialog(petya, group), await openDialog(sasha, group)]
  for (const dialog of [first, second]) {
    await dialog.getByRole("button", { name: "Отметить перевод: 12 000 000 ₽" }).click()
  }
  await expect(first).toBeHidden()

  await second.getByRole("button", { name: "Записать ещё один такой же" }).click()
  await expect(second.getByText(/Сумма больше предела/)).toBeVisible()
  await expect(second.getByText(/По рекомендации/)).toHaveCount(0)
  await second.getByRole("button", { name: "Отметить перевод" }).click()
  await expect(second.getByLabel("Сумма перевода, ₽")).toBeFocused()
  await expect(second.getByText("Такой перевод уже отмечен")).toHaveCount(0)

  // A smaller amount is a new fact, and the known duplicate is not asked about again.
  await second.getByLabel("Сумма перевода, ₽").fill("1000")
  await second.getByRole("button", { name: /1 000 ₽$/ }).click()
  await expect(second).toBeHidden()
  const { page } = sasha
  await expect(page.getByRole("main")).toContainText("Вам нужно вернуть1 000 ₽")
  await page.goto(`${group}/expenses?show=transfers`)
  const marks = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: "отметка" })
  await expect(marks).toHaveCount(2)
  await expect(marks.nth(0)).toContainText("отметка: Саша")
  await expect(marks.nth(0)).toContainText("Петя → Саша, 1 000 ₽")
  await expect(marks.nth(1)).toContainText("отметка: Петя")
  await expect(marks.nth(1)).toContainText("Петя → Саша, 12 000 000 ₽")
})

test("ten quick presses make one record", async ({ browser }) => {
  const { dima, group } = await minskTrip(browser)
  const dialog = await openDialog(dima, group)
  const sent: string[] = []
  dima.page.on("request", (request) => {
    if (request.method() === "POST") sent.push(request.url())
  })
  await dialog
    .getByRole("button", { name: "Отметить перевод: 2 000 ₽" })
    .evaluate((button: HTMLButtonElement) => {
      for (let i = 0; i < 10; i++) button.click()
    })
  await expect(dialog).toBeHidden()
  await expect(
    dima.page.getByRole("link", { name: "Вся история: 4 операции" })
  ).toBeVisible()
  expect(sent).toHaveLength(1)
})

test("a transfer outside the plan always has the reader as one side", async ({
  browser,
}) => {
  const { sasha, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(group)
  await page.getByRole("button", { name: "Отметить другой перевод" }).click()
  const dialog = page.getByRole("dialog", { name: "Отметить другой перевод" })
  await expect(dialog.getByLabel("Получатель")).toBeVisible()
  await expect(dialog.getByLabel("Отправитель")).toBeHidden()
  await dialog.getByRole("button", { name: "Поменять местами" }).click()
  await dialog.getByLabel("Отправитель").selectOption({ label: "Дима" })
  await dialog.getByLabel("Сумма перевода, ₽").fill("300")
  await dialog.getByRole("button", { name: /300 ₽/ }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole("main")).toContainText("Вам нужно вернуть300 ₽")
})
