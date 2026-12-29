/**
 * Dates for display. Only absolute dates are shown, so the text does not depend on the moment of
 * rendering, and one fixed time zone keeps the server and the browser consistent.
 *
 * @module lib/dates
 */

/** Time zone of all dates in the interface. The product is for a Russian-speaking audience. */
const TIME_ZONE = "Europe/Moscow"

const DAY = { day: "numeric", month: "short", year: "numeric" } as const

const dateFormat = new Intl.DateTimeFormat("ru-RU", { ...DAY, timeZone: TIME_ZONE })
const timeFormat = new Intl.DateTimeFormat("ru-RU", {
  timeStyle: "short",
  timeZone: TIME_ZONE,
})

/** "28 дек. 2026", without the "г." that Intl adds. */
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso)).replace(/\s?г\.$/, "")
}

/** "28 дек. 2026, 14:05" */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${timeFormat.format(new Date(iso))}`
}
