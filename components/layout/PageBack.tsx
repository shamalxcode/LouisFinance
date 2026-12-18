"use client"

import { usePathname } from "next/navigation"

import { ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { MAIN_NAV } from "./nav-config"

/** Back control for a page that sits under a main navigation page. */
export function PageBack() {
  const pathname = usePathname()
  const parent = MAIN_NAV.find((item) => pathname.startsWith(`${item.href}/`))
  if (!parent) return null

  return (
    <ButtonLink href={parent.href} size="md">
      <Icon name="chevronLeft" style={{ display: "block", flex: "none" }} />
      Back
    </ButtonLink>
  )
}
