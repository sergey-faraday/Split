/**
 * Frame of every page: header with the logo and one block of content.
 *
 * @module components/layout/page
 */

import { cn } from "cn"
import { ArrowLeft, ArrowRight } from "lucide-react"
import type { ReactNode } from "react"
import { ButtonLink, TextLink } from "@/components/ui/button"
import { Avatar, type DiscTone } from "@/components/ui/disc"
import { Link } from "@/components/ui/link"
import { Logo } from "@/components/ui/logo"
import { ViewerProvider } from "@/hooks/viewer"
import { paths } from "@/lib/paths"

/** Side paddings shared by the header and the content. */
export const gutter = "px-4 md:px-7 lg:px-12"

/** Widths of the content: a form, a text, a list of categories, two columns, the whole site. */
const WIDTHS = {
  form: "max-w-form",
  page: "max-w-page",
  medium: "max-w-medium",
  wide: "max-w-wide",
  site: "max-w-site",
  none: "",
}

/** Name of a width of the content. */
export type PageWidth = keyof typeof WIDTHS

/** Person who is signed in, as the header shows them. */
export interface HeaderUser {
  name: string
  /** Goes with every action, see `ViewerProvider`. */
  mark: string
  tone?: DiscTone
}

/**
 * Page frame.
 *
 * @param props.user - Signed-in person: the header shows the way to their groups.
 * @param props.action - Right side of the header instead of the link to the groups.
 * @param props.nav - Navigation in the middle of the header.
 */
export function Page({
  user,
  action,
  nav,
  width = "page",
  className,
  children,
}: {
  user?: HeaderUser
  action?: ReactNode
  nav?: ReactNode
  width?: PageWidth
  className?: string
  children: ReactNode
}) {
  return (
    <ViewerProvider mark={user?.mark ?? null}>
      <header className="md:border-b">
        <div
          className={cn(
            gutter,
            "mx-auto flex max-w-site items-center justify-between gap-3 py-3.5 md:py-5"
          )}
        >
          <Link
            href={user ? paths.groups : paths.home}
            aria-label={user ? "Сочтёмся: мои группы" : "Сочтёмся"}
            className="group flex min-h-11 shrink-0 items-center rounded-sm"
          >
            <Logo className="w-32 transition-transform duration-(--duration-press) ease-out group-hover:-translate-y-0.5 md:w-30 lg:w-37.5" />
          </Link>
          {nav}
          <div className="flex min-w-0 items-center gap-3">
            {action ??
              (user && (
                <TextLink
                  href={paths.groups}
                  className="flex min-h-11 items-center text-sm md:no-underline md:hover:underline"
                >
                  Мои группы
                </TextLink>
              ))}
            {user && <Avatar name={user.name} tone={user.tone} />}
          </div>
        </div>
      </header>
      <main
        className={cn(
          gutter,
          "mx-auto flex w-full flex-col gap-7 pt-3 pb-12 md:pt-6",
          WIDTHS[width],
          className
        )}
      >
        {children}
      </main>
    </ViewerProvider>
  )
}

/** Heading of a page with the way back, a line under it and an action on the right. */
export function PageTitle({
  children,
  back,
  note,
  action,
  large = false,
}: {
  children: ReactNode
  back?: { href: string; label: string }
  note?: ReactNode
  action?: ReactNode
  /** The name of a group on its first page. */
  large?: boolean
}) {
  return (
    <div className="flex items-start gap-3">
      {back && (
        <ButtonLink
          href={back.href}
          variant="soft"
          size="icon"
          aria-label={`Назад: ${back.label}`}
          className="hover:[&_svg]:-translate-x-[3px]"
        >
          <ArrowLeft aria-hidden />
        </ButtonLink>
      )}
      <div className="min-w-0 flex-1 self-center">
        <h1
          tabIndex={-1}
          className={cn(
            "display text-[1.875rem] wrap-anywhere md:text-[2.75rem]",
            large && "md:text-4xl lg:text-5xl"
          )}
        >
          {children}
        </h1>
        {note && <div className="mt-1.5 text-sm">{note}</div>}
      </div>
      {action}
    </div>
  )
}

/** Section with a heading and, on the right, a round link to the whole of it or an action. */
export function Section({
  title,
  link,
  action,
  className,
  children,
}: {
  title: ReactNode
  link?: { href: string; label: string }
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn("min-w-0", className)}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="display text-2xl md:text-[1.6875rem]">{title}</h2>
        {link && (
          <ButtonLink
            href={link.href}
            variant="soft"
            size="icon"
            aria-label={link.label}
            className="hover:[&_svg]:translate-x-[3px]"
          >
            <ArrowRight aria-hidden />
          </ButtonLink>
        )}
        {action}
      </div>
      {children}
    </section>
  )
}
