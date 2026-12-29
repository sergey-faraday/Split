"use client"
/**
 * Mounts {@link useKeyboard} once for the whole site and remembers how the person works: after a
 * key press the interface answers without motion, see `data-input` in globals.css.
 *
 * @module components/layout/keyboard-watcher
 */

import { useEffect } from "react"
import { useKeyboard } from "@/hooks/use-keyboard"

/** Renders nothing. */
export function KeyboardWatcher() {
  useKeyboard()
  useEffect(() => {
    const { dataset } = document.documentElement
    const onKey = () => void (dataset.input = "keyboard")
    const onPointer = () => void delete dataset.input
    document.addEventListener("keydown", onKey, true)
    document.addEventListener("pointerdown", onPointer, true)
    return () => {
      document.removeEventListener("keydown", onKey, true)
      document.removeEventListener("pointerdown", onPointer, true)
    }
  }, [])
  return null
}
