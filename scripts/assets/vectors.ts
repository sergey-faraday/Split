/**
 * Files that are built from the SVG sources without a browser: the logo component and the icon of
 * the tab. The unit test builds them again and compares, so a changed drawing cannot stay unbuilt.
 * Pictures need a browser, so the test compares the {@link fingerprint} of the last build.
 *
 * @module scripts/assets/vectors
 */
import { createHash } from "node:crypto"
import { globSync, readFileSync } from "node:fs"
import { format, resolveConfig } from "prettier"

/** Folder with every drawing and font of the project. */
export const SOURCES = "src/assets"

/** Pictures drawn by `pnpm assets`. */
export const PICTURES = {
  preview: "public/preview.png",
  invite: "public/preview-invite.png",
  phone: "src/app/apple-icon.png",
  favicon: "src/app/favicon.ico",
} as const

/** Remembers the sources and the pictures of the last build. */
export const FINGERPRINT_FILE = `${SOURCES}/fingerprint.txt`

/** The palette, taken from the stylesheet so that a colour is never written twice. */
export const readTokens = () =>
  /:root \{[^}]*\}/.exec(readFileSync("src/app/globals.css", "utf8"))![0]

/** Reads a drawing: its box and what is inside. */
export function vector(file: string): { viewBox: string; content: string } {
  const text = readFileSync(`${SOURCES}/${file}`, "utf8")
  const [, viewBox, content] = /viewBox="([^"]+)"[^>]*>(.*)<\/svg>/s.exec(text)!
  return { viewBox: viewBox!, content: content!.trim() }
}

/** Source of a component that draws one file with the current colour. */
function component(name: string, file: string, comment: string): string {
  const { viewBox, content } = vector(file)
  const jsx = content.replace(
    /([a-z]+)-([a-z])([a-z]*=")/g,
    (_, start: string, letter: string, rest: string) =>
      start + letter.toUpperCase() + rest
  )
  return `
/** ${comment} */
export function ${name}(props: ComponentProps<"svg">) {
  return (
    <svg viewBox="${viewBox}" fill="currentColor" aria-hidden {...props}>${jsx}</svg>
  )
}
`
}

const logo = () => `/**
 * Logo of the brand, drawn with the current colour. Built from \`${SOURCES}/brand\` by
 * \`pnpm assets\`: change the drawings there, not here.
 *
 * @module components/ui/logo
 */

import type { ComponentProps } from "react"
${component("Logo", "brand/logo.svg", "The word with the sign inside. Give the name to the link around it.")}
${component("LogoMark", "brand/mark.svg", "The sign alone.")}`

/** Icon of the tab: the sign on a rounded tile, in the middle of it. */
function icon(): string {
  const colour = (name: string) =>
    new RegExp(`--${name}: ([^;]+);`).exec(readTokens())![1]
  const [tile, mark] = [vector("brand/tile.svg"), vector("brand/mark.svg")]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="${tile.viewBox}">
  <g fill="${colour("lime")}">${tile.content}</g>
  <g fill="${colour("ink")}" transform="translate(106 96.1) scale(1.3)">${mark.content}</g>
</svg>
`
}

/** Builds the files. The keys are their paths. */
export async function buildVectors(): Promise<Record<string, string>> {
  const file = "src/components/ui/logo.tsx"
  const options = { ...(await resolveConfig(file)), filepath: file }
  return { [file]: await format(logo(), options), "src/app/icon.svg": icon() }
}

/** Hash of everything that the pictures are drawn from, then a hash of every picture. */
export function fingerprint(): string {
  const sources = createHash("sha256").update(readTokens())
  const files = globSync(`${SOURCES}/**/*.{svg,woff2}`).sort()
  for (const file of files) sources.update(file).update(readFileSync(file))
  const pictures = Object.values(PICTURES).map(
    (file) => `${createHash("sha256").update(readFileSync(file)).digest("hex")}  ${file}`
  )
  return `${[`${sources.digest("hex")}  ${SOURCES}`, ...pictures].join("\n")}\n`
}
