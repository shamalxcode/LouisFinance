import * as React from "react"

import { cn } from "@/lib/utils"

interface ChipProps extends React.ComponentProps<"button"> {
  /** Selected state, also exposed to assistive tech via aria-pressed. */
  active?: boolean
}

/** Pill-shaped toggle used for filters and view switches. */
export function Chip({ active = false, className, type = "button", ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        "min-h-11 cursor-pointer whitespace-nowrap rounded-[22px] border px-4 text-[15px]",
        active
          ? "border-navy bg-navy font-semibold text-white"
          : "border-control bg-white hover:border-navy",
        className
      )}
      {...props}
    />
  )
}
