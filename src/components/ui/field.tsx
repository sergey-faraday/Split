/**
 * Form fields: label, control, hint and error with the right ARIA links.
 *
 * @module components/ui/field
 */

import { cn } from "cn"
import { ChevronDown, CircleAlert } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

/** Look shared by inputs and selects. Text is 16 px: iOS zooms into smaller fields. */
const control =
  "h-[3.125rem] w-full min-w-0 rounded-md border border-input bg-background px-3.5 text-base font-medium transition-colors duration-(--duration-fast) placeholder:text-muted-foreground hover:border-foreground focus:border-ring disabled:opacity-60 aria-invalid:border-2 aria-invalid:border-destructive"

/** Text input. */
export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        control,
        "read-only:border-transparent read-only:bg-muted",
        className
      )}
      {...props}
    />
  )
}

/**
 * Native select. Browsers that can style its list show it in the look of the system, the others
 * open their own.
 *
 * @param props.icon - Circle in front of the chosen option: an avatar or a category.
 */
export function NativeSelect({
  className,
  icon,
  ...props
}: ComponentProps<"select"> & { icon?: ReactNode }) {
  return (
    <span data-slot="native-select" className={cn("group relative block", className)}>
      {icon && (
        <span className="pointer-events-none absolute top-1/2 left-3 z-1 flex -translate-y-1/2">
          {icon}
        </span>
      )}
      <select
        className={cn(
          control,
          "flex cursor-pointer appearance-none items-center truncate border-input bg-background pr-10",
          icon && "pl-12"
        )}
        {...props}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3.5 size-4.5 -translate-y-1/2"
      />
    </span>
  )
}

/** Message about a wrong value. Says what to do, not only what is wrong. */
export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p
      id={id}
      data-slot="field-error"
      className="flex appear gap-2 text-sm font-semibold text-destructive"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

/** Props that a control receives from {@link Field}. */
export interface ControlProps {
  id: string
  "aria-invalid"?: true
  "aria-describedby"?: string
}

/**
 * Label, control, hint and error of one value.
 *
 * @param props.children - Receives the props that connect the control with the texts around it.
 */
export function Field({
  id,
  label,
  hint,
  error,
  className,
  children,
}: {
  id: string
  label: ReactNode
  hint?: ReactNode
  error?: string
  className?: string
  children: (props: ControlProps) => ReactNode
}) {
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(" ")
  return (
    <div data-slot="field" className={cn("flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children({
        id,
        ...(error && { "aria-invalid": true }),
        ...(describedBy && { "aria-describedby": describedBy }),
      })}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}

/** A group of controls with one question: categories, split mode, participants. */
export function FieldSet({
  legend,
  error,
  errorId,
  className,
  children,
  ...props
}: ComponentProps<"fieldset"> & {
  legend: ReactNode
  error?: string
  errorId?: string
}) {
  return (
    <fieldset
      data-slot="field-set"
      aria-describedby={error ? errorId : undefined}
      className={cn("flex min-w-0 flex-col", className)}
      {...props}
    >
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {children}
      {error && (
        <div className="mt-2">
          <FieldError id={errorId}>{error}</FieldError>
        </div>
      )}
    </fieldset>
  )
}
