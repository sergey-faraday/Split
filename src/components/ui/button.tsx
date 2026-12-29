/**
 * Buttons and links. Pills of the design system on native elements: they work before the scripts
 * load.
 *
 * @module components/ui/button
 */

import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Link } from "./link"
import type { ComponentProps } from "react"
import { Spinner } from "./spinner"

/** Looks of a button. Exported for elements that only look like one. */
export const buttonVariants = cva(
  "inline-flex max-w-full shrink-0 pressable items-center justify-center gap-2 rounded-full text-center text-[0.9375rem] leading-tight font-semibold select-none disabled:cursor-default disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:transition-transform [&_svg]:duration-(--duration-press) [&_svg]:ease-out",
  {
    variants: {
      variant: {
        /** The main action. At most one per screen. */
        default: "bg-primary hover:bg-primary-hover",
        /** The main action on a lime or a grey block. */
        dark: "bg-dark text-white hover:bg-dark-hover",
        /** Everything that is not the main action. */
        soft: "bg-muted hover:bg-border",
        /** The same on a coloured block. */
        white: "bg-background hover:bg-muted",
        /** Voids a record. Only inside a confirmation. */
        destructive: "bg-destructive text-white hover:bg-destructive-hover",
      },
      size: {
        /** 48 px: main actions of a form. */
        default: "min-h-12 px-[1.375rem] py-2.5",
        /** 44 px: actions inside rows. */
        sm: "min-h-11 px-4 py-2 text-sm",
        /** A round button with one icon. */
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

type Look = VariantProps<typeof buttonVariants>

/**
 * A button. While `pending`, it keeps its width, shows a spinner and does not submit twice.
 */
export function Button({
  className,
  variant,
  size,
  pending = false,
  type = "button",
  children,
  onClick,
  ...props
}: ComponentProps<"button"> & Look & { pending?: boolean }) {
  return (
    <button
      data-slot="button"
      type={type}
      aria-disabled={pending || undefined}
      onClick={pending ? (event) => event.preventDefault() : onClick}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      {pending && <Spinner />}
      {children}
    </button>
  )
}

/** A link that looks like a button. */
export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & Look) {
  return (
    <Link
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

const textLink =
  "inline rounded-sm font-semibold underline decoration-1 underline-offset-[3px] hover:decoration-2 disabled:cursor-default disabled:opacity-60"

/** A link inside text. */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={cn(textLink, className)} {...props} />
}

/** An action that looks like a link inside text. */
export function TextButton({ className, ...props }: ComponentProps<"button">) {
  return <button type="button" className={cn(textLink, className)} {...props} />
}
