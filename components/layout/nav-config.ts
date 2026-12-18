import { ROUTES } from "@/lib/routes"

export interface NavItem {
  label: string
  href: string
  /** The item is highlighted when the current path starts with any of these. */
  matchPrefixes: string[]
}

/** Main navigation. Add an entry here to add a header link. */
export const MAIN_NAV: NavItem[] = [
  { label: "Dashboard", href: ROUTES.dashboard, matchPrefixes: [ROUTES.dashboard] },
  // The whole new-matter flow (documents, check details, claim value) lives under /matters.
  { label: "Matters", href: ROUTES.matters, matchPrefixes: [ROUTES.matters] },
  { label: "Send to systems", href: ROUTES.sendToSystems, matchPrefixes: [ROUTES.sendToSystems] },
  { label: "Connections", href: ROUTES.connections, matchPrefixes: [ROUTES.connections] },
  { label: "Audit log", href: ROUTES.auditLog, matchPrefixes: [ROUTES.auditLog] },
]

export function isNavActive(item: NavItem, pathname: string) {
  return item.matchPrefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}
