/**
 * What the server answers besides the page itself: titles of tabs, previews of shared links, icons
 * and headers. The size of the screen does not matter, so they run in one project.
 */
import type { APIRequestContext } from "@playwright/test"
import { expect, test } from "./support/people"
import { minskTrip } from "./support/prepared"

/** Reads the tags the way messengers do: from the first response, without scripts. */
async function readHead(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text()
  const head = html.slice(0, html.indexOf("</head>"))
  const tags = [...head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]*)"/g)]
  return {
    title: /<title>([^<]*)<\/title>/.exec(head)?.[1],
    ...Object.fromEntries(tags.map(([, name, content]) => [name, content])),
  } as Record<string, string | undefined>
}

test("every tab names its page, then the group, then the site", async ({ browser }) => {
  const { dima, group } = await minskTrip(browser)
  const { page } = dima
  await page.goto(`${group}/expenses`)
  const expense = (await page.getByRole("link", { name: /Такси/ }).getAttribute("href"))!
  const trip = "Поездка в Минск · Сочтёмся"
  for (const [path, title] of [
    ["/groups", "Мои группы · Сочтёмся"],
    ["/groups/new", "Новая группа · Сочтёмся"],
    [group, trip],
    [`${group}/expenses`, `История · ${trip}`],
    [`${group}/expenses?show=transfers`, `Переводы · ${trip}`],
    [`${group}/expenses?show=transport`, `Транспорт · ${trip}`],
    [`${group}/expenses/new`, `Новый расход · ${trip}`],
    [expense, `Такси · ${trip}`],
    [`${expense}/edit`, `Исправить расход · ${trip}`],
    [`${group}/balances`, `Балансы · ${trip}`],
    [`${group}/categories`, `Категории · ${trip}`],
    [`${group}/members`, `Участники · ${trip}`],
    [`${group}/explain`, `Как посчитано · ${trip}`],
    ["/g/1", "Страница не найдена · Сочтёмся"],
    ["/missing", "Страница не найдена · Сочтёмся"],
  ] as const) {
    await page.goto(path)
    await expect(page, path).toHaveTitle(title)
  }
})

test("a shared link has a headline, a text and a picture", async ({ request }) => {
  const site = "Сочтёмся: общие траты, ясный итог"
  for (const [path, title, headline, description] of [
    ["/", site, site, "Сервис сократит встречные долги"],
    ["/login", "Вход · Сочтёмся", site, "Войдите, чтобы увидеть свои группы"],
    ["/register", "Регистрация · Сочтёмся", site, "Нужны только имя, почта и пароль"],
    [
      "/join",
      "Приглашение в группу · Сочтёмся",
      "Вас пригласили в группу",
      "Откройте ссылку, чтобы вступить",
    ],
  ] as const) {
    const head = await readHead(request, path)
    expect(head, path).toMatchObject({
      title,
      "og:title": headline,
      "og:site_name": "Сочтёмся",
      "og:locale": "ru_RU",
      "twitter:card": "summary_large_image",
    })
    expect(head.description, path).toContain(description)
    expect(head["og:description"], path).toBe(head.description)

    // Messengers need a full address, the declared size and a light file.
    const picture = await request.get(new URL(head["og:image"]!).href)
    expect(picture.headers()["content-type"], path).toBe("image/png")
    const file = await picture.body()
    expect([file.readUInt32BE(16), file.readUInt32BE(20)], path).toEqual([1200, 630])
    expect(file.length, path).toBeLessThan(300 * 1024)
  }
  expect((await readHead(request, "/join")).robots).toBe("noindex")
  expect(await readHead(request, "/missing")).not.toHaveProperty("og:image")
})

test("the preview of a group link tells nothing about the group", async ({
  browser,
  request,
}) => {
  const { group } = await minskTrip(browser)
  const real = await readHead(request, `${group}/balances`)
  expect(real["og:title"]).toBe("Группа совместных расходов")
  expect(real).toEqual(await readHead(request, `/g/${crypto.randomUUID()}/balances`))
})

test("icons and the manifest are in place", async ({ page, request }) => {
  await page.goto("/login")
  const links = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
    .evaluateAll((all) =>
      all.map((link) => new URL((link as HTMLLinkElement).href).pathname)
    )
  const pictures = {
    "/favicon.ico": "image/x-icon",
    "/icon.svg": "image/svg+xml",
    "/apple-icon.png": "image/png",
  }
  expect(links.sort()).toEqual([...Object.keys(pictures), "/manifest.webmanifest"].sort())
  const answer = await request.get("/manifest.webmanifest")
  expect(answer.headers()["content-type"]).toContain("application/manifest+json")
  const manifest = await answer.json()
  expect(manifest).toMatchObject({ short_name: "Сочтёмся", start_url: "/groups" })
  expect(manifest.icons).toEqual([
    { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    { src: "/apple-icon.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ])
  for (const [path, type] of Object.entries(pictures)) {
    const picture = await request.get(path)
    expect(picture.status(), path).toBe(200)
    expect(picture.headers()["content-type"], path).toBe(type)
    expect((await picture.body()).length, path).toBeGreaterThan(500)
  }
})

test("responses carry security headers", async ({ request }) => {
  const response = await request.get("/login")
  const headers = response.headers()
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'")
  expect(headers["x-content-type-options"]).toBe("nosniff")
  expect(headers["referrer-policy"]).toBe("same-origin")
  expect(headers["x-powered-by"]).toBeUndefined()
  for (const path of ["/.env", "/.git/config", "/api/seed"]) {
    expect((await request.get(path)).status(), path).toBe(404)
  }
})
