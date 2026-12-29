/**
 * The on-screen keyboard. Playwright cannot open a real one, so both ways in which browsers
 * report it are reproduced: Android makes the page shorter, iOS shrinks only the visual viewport.
 */
import type { Page } from "@playwright/test"
import { expect, test } from "./support/people"
import { minskTrip } from "./support/prepared"

const FULL = { width: 360, height: 740 }
const KEYBOARD = 300
const VISIBLE = FULL.height - KEYBOARD

/** Android: `interactive-widget=resizes-content` shrinks the layout viewport. */
const android = {
  open: (page: Page) => page.setViewportSize({ ...FULL, height: VISIBLE }),
  close: (page: Page) => page.setViewportSize(FULL),
}

/** iOS: only `visualViewport` changes, the page stays under the keyboard. */
const ios = {
  open: (page: Page) => resizeVisualViewport(page, VISIBLE),
  close: (page: Page) => resizeVisualViewport(page, FULL.height),
}

const resizeVisualViewport = (page: Page, height: number) =>
  page.evaluate((value) => {
    const viewport = window.visualViewport!
    Object.defineProperty(viewport, "height", { configurable: true, value })
    viewport.dispatchEvent(new Event("resize"))
  }, height)

for (const [platform, keyboard] of Object.entries({ android, ios })) {
  test(`${platform}: the field and the button stay visible in the form`, async ({
    browser,
  }) => {
    const { dima, group } = await minskTrip(browser)
    const { page } = dima
    await page.goto(`${group}/expenses/new`)
    await page.getByText("Вручную", { exact: true }).click()
    const field = page.getByLabel("Доля, ₽: Дима")
    const save = page.getByRole("button", { name: "Сохранить расход" })
    await field.focus()
    await keyboard.open(page)

    await expect(page.locator("html")).toHaveAttribute("data-keyboard", "open")
    await expect(async () => {
      const button = (await save.boundingBox())!
      const input = (await field.boundingBox())!
      const panel = (await page.locator("[data-slot=form-panel]").boundingBox())!
      expect(button.y + button.height).toBeLessThanOrEqual(VISIBLE)
      expect(input.y).toBeGreaterThanOrEqual(0)
      expect(input.y + input.height).toBeLessThanOrEqual(panel.y)
      expect(panel.height).toBeLessThan(80)
    }).toPass()

    await keyboard.close(page)
    await expect(page.locator("html")).not.toHaveAttribute("data-keyboard")
  })

  test(`${platform}: the dialog fits above the keyboard`, async ({ browser }) => {
    const { dima, group } = await minskTrip(browser)
    const { page } = dima
    await page.goto(group)
    await page.getByRole("button", { name: /^Отметить перевод/ }).click()
    const dialog = page.getByRole("dialog")
    const field = dialog.getByLabel("Сумма перевода, ₽")
    await field.focus()
    await keyboard.open(page)
    await expect(async () => {
      const box = (await dialog.boundingBox())!
      const button = (await dialog
        .getByRole("button", { name: /^Отметить/ })
        .boundingBox())!
      const input = (await field.boundingBox())!
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(VISIBLE)
      expect(input.y + input.height).toBeLessThanOrEqual(button.y)
    }).toPass()
  })
}

test("numeric keyboards match the mode of the group", async ({ browser }) => {
  const { sasha, group } = await minskTrip(browser)
  const { page } = sasha
  await page.goto(`${group}/expenses/new`)
  await expect(page.getByLabel("Сумма, ₽")).toHaveAttribute("inputmode", "numeric")
  const exact = await sasha.createGroup("С копейками", { kopecks: true })
  await page.goto(`${exact}/expenses/new`)
  await expect(page.getByLabel("Сумма, ₽")).toHaveAttribute("inputmode", "decimal")
})
