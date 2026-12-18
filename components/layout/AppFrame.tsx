"use client"

import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { AppFooter } from "./AppFooter"
import { AppHeader } from "./AppHeader"

/** The documents page fits the window. Every other page still grows and scrolls with its footer. */
function fitsWindow(pathname: string) {
  return pathname.startsWith("/matters/new/documents")
}

export function AppFrame({ children }: { children: React.ReactNode }) {
  const fit = fitsWindow(usePathname())
  return (
    <div className={cn("flex min-h-dvh flex-col bg-white", fit && "h-dvh overflow-hidden")}>
      <AppHeader />
      <div className={cn("flex flex-col", fit ? "min-h-0 flex-1 overflow-hidden" : "flex-1")}>{children}</div>
      <AppFooter />
    </div>
  )
}
