/**
 * The brightest block of a page with the rosette of the brand behind the text.
 *
 * @module components/ui/hero
 */

import { cn } from "cn"
import type { ComponentProps } from "react"

/**
 * Lime while there is something to do, mint when everything is settled. The rosette turns a
 * little while a button of the block is hovered.
 */
export function Hero({
  settled = false,
  className,
  children,
  ...props
}: ComponentProps<"div"> & { settled?: boolean }) {
  return (
    <div
      data-slot="hero"
      className={cn(
        "group @container relative isolate grid content-center justify-items-start gap-1.5 overflow-hidden rounded-xl p-5.5 md:min-h-64 md:p-7 lg:min-h-75",
        settled ? "bg-mint" : "bg-primary",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        className="rosette top-0 right-[-31%] bottom-0 -z-1 my-auto w-[77%] opacity-15 transition duration-(--duration-modal) ease-out group-has-[button:hover]:scale-109 group-has-[button:hover]:rotate-13 group-has-[button:hover]:opacity-25 md:right-[-28%] md:w-[72%]"
      />
      {children}
    </div>
  )
}
