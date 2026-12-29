/**
 * Choices built on native radio buttons and checkboxes: keyboard, screen readers and forms work
 * without scripts.
 *
 * @module components/ui/choice
 */

import { cn } from "cn"
import { Check } from "lucide-react"
import type { ComponentProps } from "react"

type InputProps = Omit<ComponentProps<"input">, "type" | "className">

const focusRing =
  "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"

/** Two options side by side with a thumb that slides to the chosen one. */
export function Segments({
  name,
  value,
  options,
  onChange,
}: {
  name: string
  value: string
  options: readonly [Option, Option]
  onChange: (value: string) => void
}) {
  return (
    <div
      data-slot="segments"
      className="relative grid grid-cols-2 rounded-full bg-muted p-1"
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-dark transition-transform duration-(--duration-modal) ease-in-out",
          value === options[1].value && "translate-x-full"
        )}
      />
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            "relative flex min-h-10.5 items-center justify-center rounded-full px-2 text-[0.9375rem] font-semibold transition-colors duration-(--duration-modal) ease-in-out has-checked:text-white",
            focusRing
          )}
        >
          <input
            type="radio"
            className="sr-only"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  )
}

/** An option of {@link Segments}. */
interface Option {
  value: string
  label: string
}

/** Checkbox of the system. Put it inside a `label`. */
export function Checkbox(props: InputProps) {
  return (
    <span data-slot="checkbox" className="relative inline-flex size-6 shrink-0">
      <input
        type="checkbox"
        className="peer size-6 appearance-none rounded-[0.4375rem] border-2 border-input bg-background transition-colors duration-(--duration-fast) checked:border-dark checked:bg-dark"
        {...props}
      />
      <Check
        aria-hidden
        className="pointer-events-none absolute inset-0.5 size-5 scale-75 text-white opacity-0 transition duration-(--duration-press) ease-out peer-checked:scale-100 peer-checked:opacity-100"
      />
    </span>
  )
}
