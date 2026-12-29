/** The guide in `public/design` has its own copies of the tokens: they must not drift apart. */
import { readdirSync, readFileSync } from "node:fs"
import { expect, it } from "vitest"

const GUIDE = "public/design"

/** Custom properties of a stylesheet, the first value of each. */
function properties(file: string) {
  const found = readFileSync(file, "utf8").matchAll(/^\s*--([\w-]+):\s*([^;]+);/gm)
  return Object.fromEntries(
    [...found].reverse().map(([, name, value]) => [name!, value!])
  )
}

const guide = properties(`${GUIDE}/css/tokens.css`)
const site = properties("src/app/globals.css")
/** One spelling for both files: `#D8FA14` is `#d8fa14`, spaces do not matter. */
const plain = (value?: string) => value?.toLowerCase().replaceAll(/\s+/g, "")

it("the tokens to download are the tokens of the guide", () => {
  const groups = JSON.parse(readFileSync(`${GUIDE}/tokens.json`, "utf8")) as object
  expect(Object.assign({}, ...Object.values(groups))).toEqual(guide)
})

it("the guide and the site have the same colours and motion", () => {
  /** Roles that have another name on the site. */
  const renamed = {
    muted: "muted-foreground",
    good: "positive",
    bad: "destructive",
    focus: "ring",
  }
  const same = ["ink", "lime", "white", "surface", "line", "mint", "rose", "lavender"]
  const motion = Object.keys(guide).filter(
    (name) => /^(ease|duration)-/.test(name) && name in site
  )
  expect(motion.length).toBeGreaterThan(4)
  const pairs = [
    ...Object.entries(renamed),
    ...[...same, ...motion].map((name) => [name, name] as const),
  ]
  for (const [ours, theirs] of pairs) {
    expect(plain(guide[ours]), ours).toBe(plain(site[theirs]))
  }
})

it("every file of the guide is short and every stylesheet is connected", () => {
  const page = readFileSync(`${GUIDE}/index.html`, "utf8")
  for (const file of readdirSync(`${GUIDE}/css`)) {
    expect(page).toContain(`css/${file}`)
    const lines = readFileSync(`${GUIDE}/css/${file}`, "utf8").split("\n").length
    expect(lines, file).toBeLessThanOrEqual(600)
  }
})
