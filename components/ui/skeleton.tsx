import * as React from "react"

import { cn } from "@/lib/utils"

interface SkeletonProps extends React.ComponentProps<"span"> {
  /** Use on a navy surface, where the default grey bar would disappear. */
  tone?: "default" | "onDark"
}

/** Short shimmering bar used to stand in for a line of text or a control. */
export function Skeleton({ className, tone = "default", ...props }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("skeleton block", tone === "onDark" && "skeleton-on-dark", className)}
      {...props}
    />
  )
}
