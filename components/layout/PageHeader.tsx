import * as React from "react"

import { cn } from "@/lib/utils"
import { PageBack } from "./PageBack"

interface PageHeaderProps {
  title: React.ReactNode
  /** Short supporting line under the title. */
  description?: React.ReactNode
  /** Right-hand slot, typically the primary action. */
  action?: React.ReactNode
  className?: string
}

/** Page title block used at the top of every screen. */
export function PageHeader({ title, description, action, className }: PageHeaderProps) {
  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-4">
          <h1 className="min-w-0">{title}</h1>
          <div className="flex shrink-0 items-center gap-3">
            {action}
            <PageBack />
          </div>
        </div>
        {description && <p className="text-[17px] text-subtle">{description}</p>}
      </div>
    </div>
  )
}
