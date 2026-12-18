import * as React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

const styles = "font-semibold text-brand underline hover:text-navy"

/** Inline navigation link (underlined brand-blue). */
export function TextLink({ className, ...props }: React.ComponentProps<typeof Link>) {
  return <Link className={cn(styles, className)} {...props} />
}

/** Inline button that looks like a link, for in-page actions. */
export function LinkButton({
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type={type}
      className={cn(
        "min-h-11 cursor-pointer border-0 bg-transparent px-1 text-[15px] font-semibold text-brand hover:underline",
        className
      )}
      {...props}
    />
  )
}
