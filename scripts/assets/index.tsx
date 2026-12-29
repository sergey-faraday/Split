/**
 * `pnpm assets`: builds everything that is made of the brand. The sources are `src/assets` and the
 * colours of `src/app/globals.css`; run it after changing any of them and commit the result. A
 * unit test fails until then.
 *
 * - `src/components/ui/logo.tsx` and `src/app/icon.svg`, see `vectors.ts`;
 * - pictures that leave the site: previews of shared links and icons. They are files because
 *   messengers wait for them only briefly.
 *
 * @module scripts/assets
 */
import { readFileSync, writeFileSync } from "node:fs"
import { chromium } from "@playwright/test"
import type { CSSProperties, ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { STEP_ROUBLE } from "@/core/money"
import { formatMoney } from "@/lib/format"
import {
  buildVectors,
  FINGERPRINT_FILE,
  fingerprint,
  PICTURES,
  readTokens,
  SOURCES,
  vector,
} from "./vectors"

const dataUrl = (file: string, type: string) =>
  `url(data:${type};base64,${readFileSync(`${SOURCES}/${file}`).toString("base64")})`

/** Puts a drawing into the page as it is in its file. */
function Drawing({
  file,
  ...props
}: {
  file: string
  className?: string
  style?: CSSProperties
}) {
  const { viewBox, content } = vector(file)
  return (
    <svg
      viewBox={viewBox}
      fill="currentColor"
      {...props}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  )
}

const CSS = `
${readTokens()}
@font-face { font-family: Inter; font-weight: 400 750; src: ${dataUrl("fonts/inter.woff2", "font/woff2")} }
@font-face { font-family: Onest; font-weight: 700 900; src: ${dataUrl("fonts/onest.woff2", "font/woff2")} }
* { box-sizing: border-box; margin: 0 }
body { color: var(--ink); font: 550 25px/1.4 Inter }
svg { display: block }
.preview { position: relative; width: 1200px; height: 630px; overflow: hidden }
.logo { position: absolute; left: 64px; top: 64px; width: 300px }
h1 { position: absolute; left: 60px; bottom: 58px; font: 830 94px/1 Onest; letter-spacing: -0.035em; white-space: pre }
.tile { position: absolute; inset: 0 0 0 auto; width: 456px; background: var(--ink); display: grid; place-items: center; overflow: hidden }
.rosette { position: absolute; left: -92px; top: -5px; width: 640px; aspect-ratio: 1; background: var(--lime); opacity: .75; mask: ${dataUrl("brand/rosette.svg", "image/svg+xml")} center / contain no-repeat }
.ticket { position: relative; width: 336px; padding: 34px; background: var(--white); rotate: 8deg; box-shadow: 0 16px 48px #0006 }
.ticket h2 { font: 830 40px/1.05 Onest; letter-spacing: -0.03em }
.ticket p { display: flex; justify-content: space-between; margin-top: 10px; font-variant-numeric: tabular-nums }
.line { margin-top: 20px; padding-top: 8px; border-top: 2px dashed var(--input) }
.line b { font-weight: 680 }
.discs { display: flex; margin-top: 26px }
.discs i { width: 82px; height: 82px; margin-right: -14px; border: 5px solid var(--white); border-radius: 50%; display: grid; place-items: center }
.icon { width: 512px; height: 512px; display: grid; place-items: center }
`

/** Preview of a link: the logo and the headline on the left, a ticket on a dark tile on the right. */
function Preview({
  color,
  title,
  children,
}: {
  color: string
  title: string
  children: ReactNode
}) {
  return (
    <div className="preview" style={{ background: color }}>
      <Drawing file="brand/logo.svg" className="logo" />
      <h1>{title}</h1>
      <div className="tile">
        <span className="rosette" />
        <div className="ticket">{children}</div>
      </div>
    </div>
  )
}

const TRIP = [
  ["Ужин", 600_000],
  ["Билеты", 600_000],
  ["Такси", 150_000],
] as const

/** Home page: the same trip as on its first screen. */
const home = (
  <Preview color="var(--lime)" title={"Общие траты.\nЯсный итог."}>
    <Drawing file="brand/mark.svg" style={{ width: 44, marginBottom: 18 }} />
    <h2>Минск</h2>
    <div className="line">
      {TRIP.map(([title, amount]) => (
        <p key={title}>
          <span>{title}</span>
          <span>{formatMoney(amount, STEP_ROUBLE)}</span>
        </p>
      ))}
    </div>
    <div className="line">
      <p>
        <b>Всего</b>
        <b>{formatMoney(1_350_000, STEP_ROUBLE)}</b>
      </p>
    </div>
  </Preview>
)

const DISCS = ["var(--mint)", "var(--rose)", "var(--sky)", "var(--lime)"]

/** Invite: no name of the group and no people, a preview is seen by everybody in the chat. */
const invite = (
  <Preview color="var(--lavender)" title={"Вас\nпригласили\nв группу"}>
    <Drawing file="brand/mark.svg" style={{ width: 44, marginBottom: 18 }} />
    <h2>
      Общие
      <br />
      расходы
    </h2>
    <div className="line">
      <div className="discs">
        {DISCS.map((background, i) => (
          <i key={background} style={{ background }}>
            <Drawing
              file={i === DISCS.length - 1 ? "preview/plus.svg" : "preview/person.svg"}
              style={{ width: 40 }}
            />
          </i>
        ))}
      </div>
    </div>
  </Preview>
)

/** Icon without rounded corners: phones cut their own shape. The sign stays in the safe zone. */
const icon = (style?: CSSProperties) => (
  <div className="icon" style={{ background: "var(--lime)", ...style }}>
    <Drawing file="brand/mark.svg" style={{ width: 236 }} />
  </div>
)

/** Wraps a PNG into an ICO container: old browsers and search engines ask for `/favicon.ico`. */
function ico(png: Buffer, size: number): Buffer {
  const header = Buffer.alloc(22)
  header.writeUInt16LE(1, 2) // an icon, not a cursor
  header.writeUInt16LE(1, 4) // one picture
  header.writeUInt8(size, 6)
  header.writeUInt8(size, 7)
  header.writeUInt16LE(1, 10)
  header.writeUInt16LE(32, 12)
  header.writeUInt32LE(png.length, 14)
  header.writeUInt32LE(header.length, 18)
  return Buffer.concat([header, png])
}

const browser = await chromium.launch()

/** Draws one picture. */
async function draw(
  content: ReactNode,
  [width, height]: [number, number],
  { transparent = false } = {}
) {
  const page = await browser.newPage({ viewport: { width, height } })
  await page.setContent(`<style>${CSS}</style>${renderToStaticMarkup(content)}`)
  await page.evaluate(() => document.fonts.ready)
  const png = await page.screenshot({ omitBackground: transparent })
  await page.close()
  return png
}

/** Saves a picture and prints its weight: some messengers skip pictures over 300 KB. */
function save(file: string, content: Buffer | string) {
  writeFileSync(file, content)
  console.log(`${file}  ${Math.ceil(content.length / 1024)} KB`)
}

try {
  for (const [file, content] of Object.entries(await buildVectors())) save(file, content)
  save(PICTURES.preview, await draw(home, [1200, 630]))
  save(PICTURES.invite, await draw(invite, [1200, 630]))
  save(PICTURES.phone, await draw(icon(), [512, 512]))
  const small = icon({ zoom: 48 / 512, borderRadius: 116 })
  save(PICTURES.favicon, ico(await draw(small, [48, 48], { transparent: true }), 48))
  // The last step: an interrupted run leaves the old fingerprint, and the test notices it.
  save(FINGERPRINT_FILE, fingerprint())
} finally {
  await browser.close()
}
