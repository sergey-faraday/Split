/**
 * People of the end-to-end tests and what they do in the interface. Ready people and groups come
 * from `prepared.ts`.
 *
 * @module tests/e2e/support/people
 */
import { randomUUID } from "node:crypto"
import {
  test as base,
  expect,
  type Browser,
  type Locator,
  type Page,
} from "@playwright/test"

export const PASSWORD = "длинный тестовый пароль"

/** Values of the expense form. `split` is a list of names or exact amounts by name. */
export interface ExpenseFields {
  title: string
  amount: string
  category: string
  payer?: string
  split: string[] | Record<string, string>
}

/** One person with an own browser. */
export class Person {
  constructor(
    readonly name: string,
    readonly email: string,
    readonly page: Page,
    /** Known only for a person who was not registered by hand. */
    readonly id = ""
  ) {}

  /** Opens a browser for somebody who has no account yet. */
  static async stranger(browser: Browser, name: string): Promise<Person> {
    const page = await (await browser.newContext()).newPage()
    return new Person(name, `${randomUUID()}@test.local`, page)
  }

  /** Fills in the registration form on the page that is open. */
  async register() {
    const { page } = this
    await page.getByLabel("Имя").fill(this.name)
    await page.getByLabel("Почта").fill(this.email)
    await page.getByRole("textbox", { name: "Пароль" }).fill(PASSWORD)
    await page.getByRole("button", { name: "Зарегистрироваться" }).click()
    await expect(page).not.toHaveURL(/register/)
  }

  /** Signs in on the page that is open. */
  async signIn(page = this.page) {
    await page.getByLabel("Почта").fill(this.email)
    await page.getByRole("textbox", { name: "Пароль" }).fill(PASSWORD)
    await page.getByRole("button", { name: "Войти" }).click()
  }

  /** Signs out in a new tab of this browser and signs somebody else in there. */
  async replaceBy(other: Person): Promise<Page> {
    const tab = await this.page.context().newPage()
    await tab.goto("/groups")
    await tab.getByRole("button", { name: "Выйти" }).click()
    await expect(tab).toHaveURL(/\/$/)
    await tab.goto("/login")
    await other.signIn(tab)
    await expect(tab).toHaveURL(/\/groups$/)
    return tab
  }

  /** Creates a group and returns the path of its page. */
  async createGroup(name: string, { kopecks = false } = {}): Promise<string> {
    const { page } = this
    await page.goto("/groups/new")
    await page.getByLabel("Название группы").fill(name)
    if (kopecks) await page.getByText("Считать копейки").click()
    await page.getByRole("button", { name: "Создать группу" }).click()
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible()
    return new URL(page.url()).pathname
  }

  /** Reads the invite link from the members tab. */
  async inviteLink(group: string): Promise<string> {
    await this.page.goto(`${group}/members`)
    return this.page.getByRole("textbox", { name: "Ссылка-приглашение" }).inputValue()
  }

  /** Opens a link and joins. */
  async join(link: string) {
    await this.page.goto(link)
    await this.page.getByRole("button", { name: "Вступить в группу" }).click()
    await expect(this.page).toHaveURL(/\/g\//)
  }

  /** Fills in the expense form without saving it. */
  async fillExpense(fields: ExpenseFields) {
    const { page } = this
    await page.getByLabel("Название").fill(fields.title)
    await page.getByLabel("Сумма, ₽").fill(fields.amount)
    await page.getByLabel("Категория").selectOption({ label: fields.category })
    if (fields.payer) {
      const options = await page
        .getByLabel("Плательщик")
        .locator("option")
        .allTextContents()
      const label = options.find((option) => option.startsWith(fields.payer!))!
      await page.getByLabel("Плательщик").selectOption({ label })
    }
    if (Array.isArray(fields.split)) {
      for (const row of await page.locator("label:has([name=members])").all()) {
        const label = await row.innerText()
        const wanted = fields.split.some((name) => label.startsWith(name))
        await row.getByRole("checkbox").setChecked(wanted)
      }
      return
    }
    await page.getByText("Вручную", { exact: true }).click()
    for (const [name, amount] of Object.entries(fields.split)) {
      await page.getByLabel(`Доля, ₽: ${name}`).fill(amount)
    }
  }

  /** Adds an expense and waits for the page of the group. */
  async addExpense(group: string, fields: ExpenseFields) {
    await this.page.goto(`${group}/expenses/new`)
    await this.fillExpense(fields)
    await this.page.getByRole("button", { name: "Сохранить расход" }).click()
    await expect(this.page).toHaveURL(new RegExp(`${group}$`))
    await expect(
      this.page.getByRole("link", { name: new RegExp(fields.title) })
    ).toBeVisible()
  }
}

/** The connection breaks before the server receives anything. */
export async function loseRequests({ page }: Person, address = "**/g/**") {
  await page.route(address, (route) =>
    route.request().method() === "POST" ? route.abort() : route.fallback()
  )
}

/** The server receives the request and works, but the answer never arrives. */
export async function loseAnswers({ page }: Person, address = "**/g/**") {
  await page.route(address, async (route) => {
    if (route.request().method() !== "POST") return route.fallback()
    await route.fetch()
    await route.abort()
  })
}

/** Expenses of the assignment. */
export const DINNER: ExpenseFields = {
  title: "Ужин",
  amount: "6000",
  category: "Еда",
  payer: "Саша",
  split: ["Саша", "Дима"],
}
export const TICKETS: ExpenseFields = {
  title: "Билеты",
  amount: "6000",
  category: "Транспорт",
  payer: "Петя",
  split: ["Петя", "Саша"],
}
export const TAXI: ExpenseFields = {
  title: "Такси",
  amount: "1500",
  category: "Транспорт",
  payer: "Дима",
  split: { Дима: "500", Петя: "1000" },
}

/**
 * Clicks through the DOM instead of the mouse.
 *
 * WebKit of Playwright 1.66 on macOS with several displays shifts mouse coordinates, even on an
 * empty page: a click at (100, 100) arrives at (-2900, 2836). Real mouse clicks, with the check
 * that nothing covers the button, stay in the Chromium projects.
 */
async function clickThroughDom(browser: Browser) {
  const page = await browser.newPage()
  const locator = Object.getPrototypeOf(page.locator("html")) as Locator
  await page.close()
  locator.click = function (this: Locator) {
    return this.dispatchEvent("click")
  }
  locator.setChecked = async function (this: Locator, checked: boolean) {
    if ((await this.isChecked()) !== checked) await this.dispatchEvent("click")
  }
}

/**
 * Test that also fails on errors in the browser console. Answers 404 and aborted requests are
 * expected in some tests and are not counted.
 */
export const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [
    async ({ browser, browserName }, use) => {
      if (browserName === "webkit") await clickThroughDom(browser)
      const errors: string[] = []
      const open = browser.newContext.bind(browser)
      browser.newContext = async (options) => {
        const context = await open(options)
        context.on("weberror", (error) => errors.push(String(error.error())))
        context.on("console", (message) => {
          if (
            message.type() === "error" &&
            !message.text().startsWith("Failed to load")
          ) {
            errors.push(message.text())
          }
        })
        return context
      }
      await use()
      browser.newContext = open
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
