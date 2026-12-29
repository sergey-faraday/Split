/** The scenario of the assignment from registration to zero balances, by three people. */
import { DINNER, expect, Person, TAXI, test, TICKETS } from "./support/people"

test("three friends settle the trip to Minsk with one transfer", async ({ browser }) => {
  test.setTimeout(90_000)
  const [sasha, petya, dima] = (await Promise.all(
    ["Саша", "Петя", "Дима"].map((name) => Person.stranger(browser, name))
  )) as [Person, Person, Person]
  const { page } = dima
  let group = ""

  await test.step("three people register and gather in one group", async () => {
    for (const person of [sasha, petya, dima]) {
      await person.page.goto("/register")
      await person.register()
      await expect(person.page).toHaveURL(/\/groups$/)
    }
    group = await sasha.createGroup("Поездка в Минск")
    const link = await sasha.inviteLink(group)
    await petya.join(link)
    await dima.join(link)
  })

  await test.step("everybody records what they paid", async () => {
    await sasha.addExpense(group, DINNER)
    await petya.addExpense(group, TICKETS)
    await dima.addExpense(group, TAXI)
  })

  await test.step("Дима sees his debt, the total and the categories", async () => {
    await page.goto(group)
    const main = page.getByRole("main")
    await expect(main).toContainText(/Вам нужно вернуть2\s000\s₽Дима.*Петя/)
    await expect(main).toContainText("Общие расходы13 500 ₽")
    await expect(main).toContainText("Транспорт55,6%7 500 ₽")
    await expect(main).toContainText("Еда44,4%6 000 ₽")
  })

  await test.step("the explanation shows where the numbers come from", async () => {
    await page.getByText("Как получился расчёт").click()
    await page.getByRole("link", { name: "Почему один перевод, а не три" }).click()
    await expect(page).toHaveURL(/explain#why/)
    const main = page.getByRole("main")
    await expect(main).toContainText("3 перевода7 000 ₽")
    await expect(main).toContainText("1 перевод2 000 ₽")
    await page.getByLabel("Участник", { exact: true }).selectOption({ label: "Петя" })
    await expect(page).toHaveURL(/member=2/)
    await expect(main).toContainText("+2 000 ₽")
  })

  await test.step("Дима marks the transfer", async () => {
    await page.goto(group)
    await page.getByRole("button", { name: "Отметить перевод 2 000 ₽" }).click()
    const dialog = page.getByRole("dialog", { name: "Отметить перевод" })
    await expect(dialog).toContainText("План переводов станет пустым")
    await dialog.getByRole("button", { name: "Отметить перевод: 2 000 ₽" }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole("main")).toContainText("Все в расчёте")
  })

  await test.step("everybody is settled, the total and the history stay", async () => {
    for (const person of [sasha, petya, dima]) {
      await person.page.goto(group)
      const main = person.page.getByRole("main")
      await expect(main).toContainText("У всех 0 ₽. Переводы больше не нужны.")
      await expect(main).toContainText("Общие расходы13 500 ₽")
      await expect(
        main.getByRole("link", { name: "Вся история: 4 операции" })
      ).toBeVisible()
      await expect(main).toContainText("Перевод\u00a0· отметка: Дима")
    }
  })

  await test.step("the explanation still opens and says why nothing is left", async () => {
    await page.goto(group)
    await page.getByText("Как получился расчёт").click()
    await page.getByRole("link", { name: "Почему переводить больше не нужно" }).click()
    await expect(page).toHaveURL(/explain#why/)
    await expect(page.locator("#why")).toContainText("Платить больше не нужно")
    await expect(page.locator("#why")).toBeInViewport()
  })
})
