/** Contrast of the token pairs, read from the stylesheet itself: a new value cannot break it. */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8")

/** Value of a token as "#rrggbb"; a token may refer to another one. */
function hex(token: string): string {
  const value = new RegExp(`--${token}: ([^;]+);`).exec(css)?.[1]
  const alias = value && /^var\(--([\w-]+)\)$/.exec(value)?.[1]
  if (alias) return hex(alias)
  if (!value || !/^#[\da-f]{6}$/i.test(value)) {
    throw new Error(`Token --${token} is missing or is not a six-digit colour`)
  }
  return value
}

/** Relative luminance of a token (WCAG 2 formula). */
function luminance(token: string): number {
  const channel = (from: number) => {
    const value = parseInt(hex(token).slice(from, from + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

const contrast = (one: string, two: string) => {
  const [dark, light] = [luminance(one), luminance(two)].sort((x, y) => x - y)
  return (light! + 0.05) / (dark! + 0.05)
}

describe("contrast", () => {
  it.each([
    ["foreground", "background", 7],
    ["foreground", "primary", 7],
    ["foreground", "primary-hover", 7],
    ["white", "dark", 7],
    ["white", "dark-hover", 7],
    ["muted-foreground", "background", 4.5],
    ["muted-foreground", "muted", 4.5],
    ["accent-foreground", "lavender-soft", 4.5],
    ["accent-foreground", "background", 4.5],
    ["destructive", "background", 4.5],
    ["white", "destructive", 4.5],
    ["error-foreground", "error-soft", 4.5],
    ["warning-foreground", "warning-soft", 4.5],
    ["positive", "background", 4.5],
    ["positive", "muted", 4.5],
    ["negative", "background", 4.5],
    ["negative", "muted", 4.5],
    ["input", "background", 3],
    ["ring", "background", 3],
  ])("%s on %s is at least %d:1", (text, surface, minimum) => {
    expect(contrast(text, surface)).toBeGreaterThanOrEqual(minimum)
  })

  it.each(["lavender", "mint", "rose", "peach", "sky", "butter", "primary"])(
    "a letter or an icon on %s is at least 7:1",
    (surface) => {
      expect(contrast("foreground", surface)).toBeGreaterThanOrEqual(7)
    }
  )
})
