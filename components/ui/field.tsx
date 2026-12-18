import * as React from "react"

import { Icon } from "@/components/ui/icon"
import { cn } from "@/lib/utils"

/** Single-line text input, used for email, password, search and form values. */
export function TextInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn("h-[52px] w-full rounded-[10px] border border-field bg-white px-4", className)}
      {...props}
    />
  )
}

interface SelectProps extends React.ComponentProps<"select"> {
  /** Simple string options. Prefer `children` when you need value/label pairs. */
  options?: readonly string[]
  /** Adds an empty first option with this label (only used with `options`). */
  placeholder?: string
}

/**
 * Native select with a custom chevron inset from the right edge (not flush against the border).
 * Pass either `options` or `children` `<option>`s.
 */
export function Select({ options, placeholder, className, children, ...props }: SelectProps) {
  return (
    <div className="relative w-full min-w-0">
      <select
        className={cn(
          "h-[52px] w-full appearance-none rounded-[10px] border border-field bg-white py-0 pr-12 pl-4",
          className,
        )}
        {...props}
      >
        {children ?? (
          <>
            {placeholder && <option value="">{placeholder}</option>}
            {options?.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </>
        )}
      </select>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 flex size-5 -translate-y-1/2 items-center justify-center text-ink"
      >
        <Icon name="chevronRight" size={18} className="rotate-90" />
      </span>
    </div>
  )
}

interface FieldProps {
  label: string
  htmlFor: string
  /** Optional element on the right of the label (e.g. a help link). */
  aside?: React.ReactNode
  children: React.ReactNode
  className?: string
}

/** Label + control stacked, with an optional aside. */
export function Field({ label, htmlFor, aside, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {aside ? (
        <div className="flex items-center justify-between">
          <label htmlFor={htmlFor} className="text-[15px] font-semibold">
            {label}
          </label>
          {aside}
        </div>
      ) : (
        <label htmlFor={htmlFor} className="text-[15px] font-semibold">
          {label}
        </label>
      )}
      {children}
    </div>
  )
}
