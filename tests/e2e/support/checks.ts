/** Checks of a page that do not depend on what it shows. */
import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"

/** Elements that stick out to the right when the page scrolls sideways, empty when it does not. */
export const overflowing = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, clientWidth } = document.documentElement
    if (scrollWidth <= clientWidth) return []
    return [...document.querySelectorAll("body *")]
      .filter((element) => element.getBoundingClientRect().right > clientWidth + 0.5)
      .map((element) => element.outerHTML.slice(0, 160))
  })

/**
 * Rules of WCAG 2.2 AA and good practice that axe has found broken, with the elements. Motion
 * blends the colours, so axe looks at the picture that stays.
 */
export async function violations(page: Page, part = "html") {
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((move) => move.effect?.getTiming().iterations !== Infinity)
        .map((move) => move.finished)
    )
  )
  const found = await new AxeBuilder({ page })
    .include(part)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
    .analyze()
  return found.violations.map(({ id, nodes }) => [id, nodes.map((node) => node.html)])
}
