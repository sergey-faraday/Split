/**
 * Tells screen readers about a saved change. The visible confirmation is the page itself: new
 * balances, a new row in the history.
 *
 * @module lib/announce
 */

/** Id of the live region in the root layout. */
export const STATUS_ID = "status"

/**
 * Announces a text and moves the focus to the page heading, because the button that was pressed
 * may have disappeared together with its dialog.
 */
export function announce(text: string): void {
  const status = document.getElementById(STATUS_ID)
  if (status) status.textContent = text
  document.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true })
}
