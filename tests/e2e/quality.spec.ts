/** Every page at every width: no horizontal scrolling, no accessibility violations. */
import type { Page } from "@playwright/test"
import { overflowing, violations } from "./support/checks"
import { expect, test } from "./support/people"
import { minskTrip, newPerson, newPeople, newGroup } from "./support/prepared"

const WIDTHS = [320, 360, 768, 1024, 1280]

/** Sums wider than their block. Rows of lists stick out by 8 px on purpose: it is their highlight. */
const cutOff = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("main td, main dd, main li, main p, dialog[open] *")]
      .filter((element) => element.textContent?.includes("₽"))
      .filter((element) => getComputedStyle(element).display !== "inline")
      .filter((element) => element.clientWidth > 1)
      .filter((element) => element.scrollWidth > element.clientWidth + 8)
      .map((element) => element.outerHTML.slice(0, 200))
  )

/**
 * Controls that something else lies on, so a press would hit the other thing. Every one is first
 * scrolled to the middle: sticky panels cover only the edges.
 */
const covered = (page: Page) =>
  page.evaluate(() => {
    const controls = document.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, summary"
    )
    const shown = [...controls].filter((element) => {
      const { width, height } = element.getBoundingClientRect()
      return width > 1 && height > 1 && element.checkVisibility({ opacityProperty: true })
    })
    return shown
      .filter((element) => {
        element.scrollIntoView({ block: "center", behavior: "instant" })
        const [box] = element.getClientRects()
        const top = document.elementFromPoint(
          box!.x + box!.width / 2,
          box!.y + box!.height / 2
        )
        const label = (element as HTMLInputElement).labels?.[0]
        return !top || !(element.contains(top) || label?.contains(top))
      })
      .map((element) => element.outerHTML.slice(0, 160))
  })

const PUBLIC = ["/", "/login", "/register", "/join", "/missing"]

test("pages fit the screen and pass axe", async ({ browser }) => {
  test.setTimeout(120_000)
  const { sasha, dima, group } = await minskTrip(browser)
  await dima.page.goto(`${group}/expenses`)
  const expense = await dima.page
    .getByRole("link", { name: /Такси/ })
    .getAttribute("href")
  const inside = [
    "",
    "/expenses",
    "/expenses?show=transport",
    "/balances",
    "/categories",
    "/members",
    "/explain",
    "/expenses/new",
  ]
  const visits = [
    ...PUBLIC.map((path) => ({ page: null, path })),
    ...["/groups", "/groups/new"].map((path) => ({ page: dima.page, path })),
    ...inside.map((path) => ({ page: dima.page, path: group + path })),
    { page: dima.page, path: expense! },
    { page: dima.page, path: `${expense}/edit` },
    { page: sasha.page, path: `${group}/members` },
  ]
  const anonymous = await (await browser.newContext()).newPage()
  for (const visit of visits) {
    const page = visit.page ?? anonymous
    const size = page.viewportSize()!
    await page.goto(visit.path)
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: size.height })
      expect(await overflowing(page), `${visit.path} at ${width}`).toEqual([])
      expect(await covered(page), `${visit.path} at ${width}`).toEqual([])
    }
    await page.setViewportSize(size)
    expect(await violations(page), visit.path).toEqual([])
  }
})

test("dialogs and forms pass axe, also with mistakes in them", async ({ browser }) => {
  const { dima, group } = await minskTrip(browser)
  const { page } = dima
  await page.goto(group)
  const dialog = page.getByRole("dialog")
  for (const name of [/^Отметить перевод/, "Отметить другой перевод"]) {
    await page.getByRole("button", { name }).click()
    await expect(dialog).toBeVisible()
    expect(await violations(page, "dialog[open]")).toEqual([])
    await dialog.getByLabel("Сумма перевода, ₽").fill("")
    await dialog.getByRole("button", { name: /^Отметить перевод/ }).click()
    await expect(dialog.getByText("Введите сумму")).toBeVisible()
    expect(await violations(page, "dialog[open]")).toEqual([])
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
  }

  await page.goto(`${group}/expenses/new`)
  await page.getByRole("button", { name: "Сохранить расход" }).click()
  await expect(page.getByText("Введите название расхода")).toBeVisible()
  expect(await violations(page)).toEqual([])
})

test("the largest debts of two people fit every page and dialog", async ({ browser }) => {
  const [first, second] = await newPeople(
    browser,
    "Константин Константинопольский",
    "Александра Преображенская"
  )
  const group = await newGroup(
    "Стройка",
    [first, second],
    ["Дом", "Баня"].map((title) => ({
      title,
      category: "shopping",
      payer: 1,
      shares: { 2: 9_999_999.99 },
    })),
    { kopecks: true }
  )
  const { page } = second
  for (const path of ["", "/balances", "/explain", "/explain?member=1"]) {
    await page.goto(group + path)
    for (const width of [320, 360, 390, 430, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 740 })
      expect(await overflowing(page), `${path} at ${width}`).toEqual([])
      expect(await cutOff(page), `${path} at ${width}`).toEqual([])
    }
  }
  await page.goto(group)
  await page.getByRole("button", { name: /^Отметить перевод/ }).click()
  const dialog = page.getByRole("dialog")
  await expect(
    dialog.getByRole("button", { name: "Отметить перевод: 19 999 999,98 ₽" })
  ).toBeVisible()
  for (const width of [320, 360, 1280]) {
    await page.setViewportSize({ width, height: 740 })
    expect(await cutOff(page), `dialog at ${width}`).toEqual([])
  }
})

test("long names and large sums do not break the layout", async ({ browser }) => {
  const name = "Константин-Александр Константинопольский-Рождест"
  const person = await newPerson(browser, name)
  const purchase = {
    title: "Беспрерывноеназвание".repeat(5),
    category: "fun" as const,
    payer: 1,
    shares: { 1: 9_999_999.99 },
  }
  const group = await newGroup("Очень".repeat(18), [person], [purchase], {
    kopecks: true,
  })
  const { page } = person
  for (const path of [
    "",
    "/expenses",
    "/balances",
    "/categories",
    "/members",
    "/explain",
  ]) {
    await page.goto(group + path)
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 740 })
      expect(await overflowing(page), `${path} at ${width}`).toEqual([])
    }
  }
})
