/**
 * Single source of truth for every URL in the app.
 * Never hard-code a path in a component: import it from here.
 */
export const ROUTES = {
  signIn: "/login",
  dashboard: "/dashboard",
  matters: "/matters",
  newMatter: "/matters/new",
  addDocuments: "/matters/new/documents",
  checkDetails: "/matters/new/check-details",
  claimValue: "/matters/new/claim-value",
  sendToSystems: "/send-to-systems",
  connections: "/connections",
  auditLog: "/audit-log",
} as const

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES]
