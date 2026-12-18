import type { AuditEntry } from "@/data/audit-log"
import type { AppNotification } from "@/data/notifications"

/** What GET /api/activity returns. Shared by the audit page and the header bell. */
export interface ActivityFeed {
  entries: AuditEntry[]
  notices: AppNotification[]
}
