/** Small things that make the interface comfortable: disclosure, clipboard, motion. */
import { expect, test } from "./support/people"
import { minskTrip, newPerson, newGroup } from "./support/prepared"

test("balances open their parts on a phone and are a table on a desktop", async ({
  browser,
}) => {
  const { sasha, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/balances`)
  if (page.viewportSize()!.width < 768) {
    const petya = page
      .getByRole("listitem")
      .filter({ hasText: /^П?Петя/ })
      .locator("details")
    await expect(petya.getByText("Оплачено за группу")).toBeHidden()
    await petya.locator("summary").click()
    await expect(petya.getByText("Оплачено за группу")).toBeVisible()
    await expect(petya).toContainText("Оплачено за группуБилеты 6 000 ₽+6 000 ₽")
    await expect(petya).toContainText(
      "Доля в расходахТакси 1 000 ₽, Билеты 3 000 ₽−4 000 ₽"
    )
    await expect(petya).toContainText("Баланс: к получению+2 000 ₽")
    await expect(petya).not.toContainText("Отправлено")
  } else {
    const petya = page.getByRole("row", { name: /Петя/ })
    await expect(petya).toContainText("6 000 ₽4 000 ₽0 ₽+2 000 ₽к получению")
  }
  await expect(page.getByRole("main")).toContainText("сходится")
})

test("the invite link is copied with one press", async ({ browser }) => {
  const sasha = await newPerson(browser, "Саша")
  const { page } = sasha
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
  const link = await sasha.inviteLink(await newGroup("Дача", [sasha]))
  await page.getByRole("button", { name: "Скопировать" }).click()
  await expect(page.getByRole("button", { name: "Скопировано" })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link)
})

test("the dialog opens in 250 ms, and at once with reduced motion or from the keyboard", async ({
  browser,
}) => {
  const { dima, group } = await minskTrip(browser)
  const { page } = dima
  await page.goto(group)
  const open = page.getByRole("button", { name: /^Отметить перевод/ })
  await open.click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveCSS("transition-duration", /^0\.25s/)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(dialog).toHaveCSS("transition-duration", "0.001s")
  await page.emulateMedia({ reducedMotion: "no-preference" })

  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveCSS("transition-duration", "0s")
  expect(await dialog.evaluate((element) => element.getAnimations().length)).toBe(0)
  await expect(dialog.locator(":focus")).toHaveCount(1)
})
