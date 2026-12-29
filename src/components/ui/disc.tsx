/**
 * Coloured circle with a letter or an icon.
 *
 * @module components/ui/disc
 */

import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import type { ReactNode } from "react"

/** Backgrounds in the order in which members and categories take them. */
export const DISC_TONES = ["peach", "lavender", "mint", "rose", "sky", "butter"] as const

const disc = cva(
  "inline-grid aspect-square shrink-0 place-items-center rounded-full leading-none font-bold",
  {
    variants: {
      tone: {
        peach: "bg-peach",
        lavender: "bg-lavender",
        mint: "bg-mint",
        rose: "bg-rose",
        sky: "bg-sky",
        butter: "bg-butter",
        lime: "bg-primary",
      },
      size: {
        sm: "w-7 text-xs [&_svg]:size-4",
        default: "w-10.5 text-[1.0625rem] [&_svg]:size-5",
        lg: "w-16 text-2xl [&_svg]:size-7.5",
      },
    },
    defaultVariants: { size: "default" },
  }
)

/** A background of {@link Disc}. */
export type DiscTone = NonNullable<VariantProps<typeof disc>["tone"]>

/** Decorative: the name or the category always stands next to it as text. */
export function Disc({
  tone,
  size,
  className,
  children,
}: VariantProps<typeof disc> & { className?: string; children: ReactNode }) {
  return (
    <span data-slot="disc" aria-hidden className={cn(disc({ tone, size }), className)}>
      {children}
    </span>
  )
}

/** Circle with the first letter of a name. */
export function Avatar({
  name,
  tone = "mint",
  size,
}: {
  name: string
  tone?: DiscTone
  size?: "sm" | "lg"
}) {
  return (
    <Disc tone={tone} size={size}>
      {[...name.trim()][0]?.toUpperCase()}
    </Disc>
  )
}
