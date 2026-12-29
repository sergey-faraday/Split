/**
 * What every person sees when the debts are not as simple as in the assignment: a debtor of two
 * people, a creditor of two, somebody who is settled while the others are not, an overpayment,
 * a void after everybody has paid.
 */
import { expect, test, type Person } from "./support/people"
import { newPeople, newGroup } from "./support/prepared"

/** Expected main block and balance of a person. */
type Seen = [person: Person, block: string, balance: string]

/** Checks that the group, its table of balances and the list of groups say the same. */
async function everybodySees(group: string, expected: Seen[]) {
  await Promise.all(
    expected.map(async ([{ page }, block, balance]) => {
      await page.goto(group)
      await expect(page.getByRole("main")).toContainText(block)
      await page.goto("/groups")
      await expect(
        page.getByRole("main").getByRole("link", { name: /Дача/ })
      ).toContainText(balance)
      await page.goto(`${group}/balances`)
      const phone = page.viewportSize()!.width < 768
      for (const [{ name }, , other] of expected) {
        const row = phone
          ? page.locator("summary").filter({ hasText: name })
          : page.getByRole("row", { name: new RegExp(name) })
        await expect(row).toContainText(other)
      }
    })
  )
}

test("every role sees its own debt, and all pages agree", async ({ browser }) => {
  test.setTimeout(90_000)
  const [anya, borya, vera, gena] = await newPeople(
    browser,
    "Аня",
    "Боря",
    "Вера",
    "Гена"
  )
  const group = await newGroup(
    "Дача",
    [anya, borya, vera, gena],
    [
      { title: "Мясо", category: "food", payer: 1, shares: { 1: 300, 2: 300, 3: 300 } },
      { title: "Уголь", category: "food", payer: 2, shares: { 2: 300, 3: 300 } },
      { title: "Дрова", category: "food", payer: 4, shares: { 3: 400, 4: 400 } },
    ]
  )

  await test.step("one owes two people, one is settled among debts of others", async () => {
    await everybodySees(group, [
      [anya, "Вам должны600 ₽", "+600 ₽к получению"],
      [borya, "Вы в расчёте", "0 ₽в расчёте"],
      [vera, "Вам нужно вернуть1 000 ₽", "−1 000 ₽к возврату"],
      [gena, "Вам должны400 ₽", "+400 ₽к получению"],
    ])
    await borya.page.goto(group)
    await expect(borya.page.getByText("Все переводы группы: 2")).toBeVisible()
    await expect(borya.page.getByRole("button", { name: /получатель/ })).toHaveCount(0)
  })

  await test.step("an overpayment turns the creditor into a debtor", async () => {
    const { page } = vera
    await page.goto(group)
    await expect(page.getByRole("button", { name: /получатель Гена/ })).toBeVisible()
    await page.getByRole("button", { name: /получатель Аня/ }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByLabel("Сумма перевода, ₽").fill("800")
    await dialog.getByRole("button", { name: "Всё равно отметить: 800 ₽" }).click()
    await expect(dialog).toBeHidden()
    await everybodySees(group, [
      [anya, "Вам нужно вернуть200 ₽", "−200 ₽к возврату"],
      [borya, "Вы в расчёте", "0 ₽в расчёте"],
      [vera, "Вам нужно вернуть200 ₽", "−200 ₽к возврату"],
      [gena, "Вам должны400 ₽", "+400 ₽к получению"],
    ])
  })

  await test.step("the creditor marks both transfers, everybody is settled", async () => {
    const { page } = gena
    for (const from of ["Аня", "Вера"]) {
      await page.goto(group)
      const row = page.getByRole("button", { name: new RegExp(`перевод ${from}`) })
      const last = page.getByRole("button", { name: "Отметить перевод 200 ₽" })
      await row.or(last).click()
      const dialog = page.getByRole("dialog")
      await dialog.getByRole("button", { name: "Отметить перевод: 200 ₽" }).click()
      await expect(dialog).toBeHidden()
    }
    await everybodySees(
      group,
      [anya, borya, vera, gena].map((person) => [person, "Все в расчёте", "0 ₽в расчёте"])
    )
    await page.goto(group)
    await expect(page.getByRole("main")).toContainText("Общие расходы2 300 ₽")
  })

  await test.step("a void after that brings the money back as a debt", async () => {
    const { page } = gena
    await page.goto(`${group}/expenses`)
    await page.getByRole("link", { name: /Дрова/ }).click()
    await page.getByRole("button", { name: "Отменить расход" }).click()
    const dialog = page.getByRole("dialog")
    await dialog.getByRole("button", { name: "Отменить расход" }).click()
    await expect(page.getByText("В расчёте эта запись не участвует")).toBeVisible()
    await everybodySees(group, [
      [anya, "Вы в расчёте", "0 ₽в расчёте"],
      [borya, "Вы в расчёте", "0 ₽в расчёте"],
      [vera, "Вам должны400 ₽", "+400 ₽к получению"],
      [gena, "Вам нужно вернуть400 ₽", "−400 ₽к возврату"],
    ])
    await page.goto(group)
    await expect(page.getByRole("main")).toContainText("Общие расходы1 500 ₽")
  })

  await test.step("without expenses the transfers still explain the balance", async () => {
    for (const [{ page }, title] of [
      [anya, "Мясо"],
      [borya, "Уголь"],
    ] as const) {
      await page.goto(`${group}/expenses`)
      await page.getByRole("link", { name: new RegExp(title) }).click()
      await page.getByRole("button", { name: "Отменить расход" }).click()
      const dialog = page.getByRole("dialog")
      await dialog.getByRole("button", { name: "Отменить расход" }).click()
      await expect(page.getByText("В расчёте эта запись не участвует")).toBeVisible()
    }
    const main = vera.page.getByRole("main")
    await vera.page.goto(`${group}/explain`)
    await expect(main).toContainText("«оплачено» и «доля» равны нулю")
    await expect(main).toContainText("+1 000 ₽")
    await expect(main).not.toContainText("баланс равен нулю")
  })
})
