"use client"
/**
 * Tells the styles about the on-screen keyboard.
 *
 * Android with `interactive-widget=resizes-content` shrinks the page itself; iOS only shrinks the
 * visual viewport and leaves the page under the keyboard. The hook covers both and writes to the
 * root element:
 *
 * - `data-keyboard="open"`: enables the `keyboard:` variant (compact panel of a form);
 * - `--keyboard-inset`: how much of the page is hidden, 0 where the browser resizes the page;
 * - `--visible-top` and `--visible-height`: the part that is left, used by dialogs.
 *
 * @module hooks/use-keyboard
 */

import { useEffect } from "react"

/** Anything lower is a browser toolbar, not a keyboard. */
const MIN_KEYBOARD_HEIGHT = 120

/** Fields that open a keyboard. */
const TYPING =
  "textarea, input:not([type=radio], [type=checkbox], [type=button], [type=submit])"

/** Watches the visual viewport for the whole life of the page. Mounted once in the layout. */
export function useKeyboard(): void {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport || !window.matchMedia("(pointer: coarse)").matches) return
    const root = document.documentElement
    let fullHeight = window.innerHeight
    let width = window.innerWidth

    const update = () => {
      if (window.innerWidth !== width) {
        // Rotation: the old height says nothing about the new orientation.
        width = window.innerWidth
        fullHeight = window.innerHeight
      }
      fullHeight = Math.max(fullHeight, window.innerHeight)
      const field = document.activeElement
      const typing = field instanceof HTMLElement && field.matches(TYPING)
      const visible = viewport.height * viewport.scale
      const open = typing && fullHeight - visible > MIN_KEYBOARD_HEIGHT

      if (!open) {
        delete root.dataset.keyboard
        root.style.removeProperty("--keyboard-inset")
        root.style.removeProperty("--visible-top")
        root.style.removeProperty("--visible-height")
        return
      }
      const inset = Math.max(window.innerHeight - visible - viewport.offsetTop, 0)
      root.dataset.keyboard = "open"
      root.style.setProperty("--keyboard-inset", `${Math.round(inset)}px`)
      root.style.setProperty("--visible-top", `${Math.round(viewport.offsetTop)}px`)
      root.style.setProperty("--visible-height", `${Math.round(visible)}px`)
    }

    /** Brings the field above the sticky panel once the keyboard has settled. */
    const onResize = () => {
      update()
      if (root.dataset.keyboard)
        document.activeElement?.scrollIntoView({ block: "nearest" })
    }

    viewport.addEventListener("resize", onResize)
    viewport.addEventListener("scroll", update)
    document.addEventListener("focusin", update)
    document.addEventListener("focusout", update)
    return () => {
      viewport.removeEventListener("resize", onResize)
      viewport.removeEventListener("scroll", update)
      document.removeEventListener("focusin", update)
      document.removeEventListener("focusout", update)
    }
  }, [])
}
