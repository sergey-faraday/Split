/** Files built from `src/assets`. After changing a drawing, a font or a colour run `pnpm assets`. */
import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import {
  buildVectors,
  fingerprint,
  FINGERPRINT_FILE,
  PICTURES,
} from "../../scripts/assets/vectors"

const HINT = "запустите pnpm assets"

it("the logo and the icon of the tab are built from the current drawings", async () => {
  for (const [file, content] of Object.entries(await buildVectors())) {
    expect(readFileSync(file, "utf8"), HINT).toBe(content)
  }
})

it("the pictures are those that were drawn from the current sources", () => {
  expect(readFileSync(FINGERPRINT_FILE, "utf8"), HINT).toBe(fingerprint())
})

it("the preview of an invite is not the preview of the site", () => {
  const [site, invite] = [PICTURES.preview, PICTURES.invite].map((f) => readFileSync(f))
  expect(site!.equals(invite!)).toBe(false)
})
