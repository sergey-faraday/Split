/**
 * The only way to link pages of the site.
 *
 * @module components/ui/link
 */

import NextLink from "next/link"
import type { ComponentProps } from "react"

/**
 * Client-side navigation without preloading. Every page depends on the session, so a preloaded
 * page carries no data and still costs the database two transactions per visible link: on the
 * group page that was 15 transactions instead of 4.
 */
export function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />
}
