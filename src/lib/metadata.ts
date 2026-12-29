/**
 * Titles and link previews. A tab shows the specific part first and the brand last, because
 * browsers cut the end. A preview is seen by everybody in the chat, so it never names a group.
 *
 * @module lib/metadata
 */
import type { Metadata } from "next"

/** Name of the product as the browser and messengers show it. */
export const SITE_NAME = "Сочтёмся"

/** The title of the site: the tab of the home page and the preview of any page without its own. */
export const SITE_TITLE = `${SITE_NAME}: общие траты, ясный итог`

/** One sentence about the product for search results and previews. */
export const SITE_DESCRIPTION =
  "Записывайте расходы вместе. Сервис сократит встречные долги и покажет, кто кому сколько должен перевести."

/** Pictures of the previews. Drawn by `pnpm assets`, the files are in `public`. */
const PICTURES = {
  site: {
    url: "/preview.png",
    alt: "Общие траты. Ясный итог. Рядом билет с расходами поездки",
  },
  invite: { url: "/preview-invite.png", alt: "Вас пригласили в группу" },
}

/** What a page open to everybody says about itself. */
interface PublicPage {
  /** Text of the tab. The brand is added by the root layout. */
  title: Metadata["title"]
  description: string
  /** Headline of the preview. Messengers print the brand next to it. */
  preview?: string
  picture?: keyof typeof PICTURES
  /** The address without parameters, for search engines. */
  path?: string
}

/** Metadata of a page open to everybody: the tab, search results and the preview of a link. */
export function publicPage({
  title,
  description,
  preview = SITE_TITLE,
  picture = "site",
  path,
}: PublicPage): Metadata {
  return {
    title,
    description,
    ...(path && { alternates: { canonical: path } }),
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "ru_RU",
      title: preview,
      description,
      images: { ...PICTURES[picture], width: 1200, height: 630, type: "image/png" },
    },
    twitter: { card: "summary_large_image" },
  }
}
