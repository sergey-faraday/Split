/**
 * `/manifest.webmanifest`: name and icon for people who put the site on the home screen.
 * The browser keeps its buttons (`minimal-ui`), so nobody gets stuck without "back".
 *
 * @module app/manifest
 */
import type { MetadataRoute } from "next"
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/metadata"
import { paths } from "@/lib/paths"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_TITLE,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    lang: "ru",
    start_url: paths.groups,
    display: "minimal-ui",
    background_color: "white",
    theme_color: "white",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      {
        src: "/apple-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
