import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Centered content column used by every page under the app shell.
 * Same max-width and horizontal padding as AppHeader so edges line up.
 */
export function PageMain({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      className={cn(
        "mx-auto flex w-full max-w-[1560px] flex-col gap-12 px-5 pt-8 pb-16 sm:px-6",
        className
      )}
      {...props}
    />
  )
}
