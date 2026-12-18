import type { Metadata } from "next"

import { AuditLogView } from "@/components/audit-log/AuditLogView"
import { PageMain } from "@/components/layout/PageMain"

export const metadata: Metadata = { title: "Audit log" }

export default function AuditLogPage() {
  return (
    <PageMain className="gap-[26px] pb-14">
      <AuditLogView />
    </PageMain>
  )
}
