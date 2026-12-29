/**
 * Root layout: the self-hosted fonts, metadata, the live region for screen readers and the
 * keyboard watcher. Everything visible belongs to the pages.
 *
 * @module app/layout
 */
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import type { ReactNode } from "react"
import { KeyboardWatcher } from "@/components/layout/keyboard-watcher"
import { STATUS_ID } from "@/lib/announce"
import { publicPage, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/metadata"
import "./globals.css"

/** Text and controls. */
const inter = localFont({
  src: "../assets/fonts/inter.woff2",
  weight: "400 750",
  variable: "--font-inter",
  display: "swap",
})

/** Headings and large sums. */
const onest = localFont({
  src: "../assets/fonts/onest.woff2",
  weight: "700 900",
  variable: "--font-onest",
  display: "swap",
})

/**
 * Defaults of every page. Previews need absolute addresses, so they are built from `APP_URL`.
 * It is read directly, not through `env()`: `next build` runs with an empty environment.
 */
export const metadata: Metadata = {
  ...publicPage({ title: SITE_TITLE, description: SITE_DESCRIPTION }),
  title: { default: SITE_TITLE, template: `%s · ${SITE_NAME}` },
  metadataBase: process.env.APP_URL ? new URL(process.env.APP_URL) : null,
  applicationName: SITE_NAME,
  // Sums and dates must not turn into links to the phone and the calendar.
  formatDetection: { telephone: false, date: false, address: false, email: false },
}

export const viewport: Viewport = {
  themeColor: "white",
  // The page shrinks together with the visible area when the keyboard opens (Android).
  interactiveWidget: "resizes-content",
  viewportFit: "cover",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" className={`${inter.variable} ${onest.variable}`}>
      <body>
        {children}
        <p id={STATUS_ID} role="status" className="sr-only" />
        <KeyboardWatcher />
      </body>
    </html>
  )
}
