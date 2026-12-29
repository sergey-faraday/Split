/**
 * The guide of the design system in `public/design`: every topic opens without an error and fits
 * the screen. It is not a part of the build, so a broken import shows only in a browser.
 */
import type { Page } from "@playwright/test"
import { overflowing, violations } from "./support/checks"
import { expect, test } from "./support/people"

const SECTIONS = {
  foundations: 23,
  components: 66,
  patterns: 40,
  product: 14,
  resources: 7,
  case: 5,
  about: 4,
}
const HOME = "/design/index.html"

/** Opens the guide and collects everything the browser complains about. */
async function openGuide(page: Page) {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  page.on("response", (answer) => {
    if (answer.status() >= 400) problems.push(`${answer.status()} ${answer.url()}`)
  })
  await page.goto(HOME)
  await expect(page.locator("main h1")).toBeVisible()
  return problems
}

/** Every page of the guide with its title: the sections and their topics. */
const pagesOf = (page: Page) =>
  page.evaluate(async (file) => {
    const { data } = (await import(file)) as {
      data: Record<string, [string, string, string, { id: string; title: string }[]]>
    }
    return Object.entries(data).flatMap(([section, [name, , , topics]]) => [
      { section, url: section, title: name },
      ...topics.map(({ id, title }) => ({ section, url: `${section}/${id}`, title })),
    ])
  }, "/design/js/catalog.js")

/** Goes to a topic without loading the page again. */
async function open(page: Page, url: string) {
  await page.evaluate((next) => {
    location.hash = `#/${next}`
  }, url)
}

for (const [section, count] of Object.entries(SECTIONS)) {
  test(`guide: every topic of "${section}" opens and fits`, async ({ page }) => {
    test.setTimeout(90_000)
    const problems = await openGuide(page)
    const all = await pagesOf(page)
    const mine = all.filter((entry) => entry.section === section)
    expect(mine).toHaveLength(count + 1)
    const known = new Set(["", "docs", "direction", ...all.map(({ url }) => url)])
    const { width, height } = page.viewportSize()!
    const widths = width < 768 ? [width, 320] : [width, 768]

    for (const { url, title } of mine) {
      await open(page, url)
      await expect(page.locator("main h1").first(), url).toHaveText(title)
      for (const size of widths) {
        await page.setViewportSize({ width: size, height })
        expect(await overflowing(page), `${url} at ${size}`).toEqual([])
      }
      await page.setViewportSize({ width, height })
      const links = await page
        .locator('main a[href^="#/"]')
        .evaluateAll((found) => found.map((link) => link.getAttribute("href")!.slice(2)))
      expect(
        links.filter((link) => !known.has(link)),
        `links of ${url}`
      ).toEqual([])
    }
    expect(problems).toEqual([])
  })
}

test("guide: the case passes axe and shows every picture", async ({ page }) => {
  test.setTimeout(60_000)
  await openGuide(page)
  const pages = (await pagesOf(page)).filter(({ section }) => section === "case")
  for (const { url } of pages) {
    await open(page, url)
    await expect(page.locator(".c-case")).toBeVisible()
    for (const picture of await page.locator(".c-case img").all()) {
      await picture.scrollIntoViewIfNeeded()
      await expect(picture, url).not.toHaveJSProperty("naturalWidth", 0)
    }
    expect(await violations(page), url).toEqual([])
  }
})

test("guide: a short address, the search and the prototype work", async ({ page }) => {
  await page.goto("/design")
  await expect(page).toHaveURL(/\/design\/index\.html/)
  await expect(page).toHaveTitle(/Сочтёмся/)
  await page.keyboard.press("ControlOrMeta+k")
  await page.getByPlaceholder("Что ищем?").fill("аудит")
  await page.getByRole("dialog").getByRole("link", { name: /аудит/i }).first().click()
  await expect(page.locator("main h1")).toContainText("аудит")

  await open(page, "product/group")
  await expect(page.locator("main")).toContainText("2 000 ₽")
})
