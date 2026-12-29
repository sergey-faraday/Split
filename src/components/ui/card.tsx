/**
 * Block with a background of its own.
 *
 * @module components/ui/card
 */

import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type { ComponentProps } from "react"

const card = cva("min-w-0 rounded-lg p-4.5", {
  variants: {
    tone: {
      /** Forms, invites, side information. */
      soft: "bg-muted",
      /** The part of a page that answers its question. */
      lavender: "bg-lavender-soft",
      /** A list next to other blocks. */
      line: "border",
    },
  },
  defaultVariants: { tone: "soft" },
})

/** A rounded block. The lime one is {@link Hero}. */
export function Card({
  tone,
  className,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof card>) {
  return <div data-slot="card" className={cn(card({ tone }), className)} {...props} />
}
