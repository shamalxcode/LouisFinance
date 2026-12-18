import type { Metadata } from "next"

import { ConnectionsView } from "@/components/connections/ConnectionsView"
import { PageMain } from "@/components/layout/PageMain"

export const metadata: Metadata = { title: "Connections" }

export default function ConnectionsPage() {
  return (
    <PageMain className="gap-7 pb-14">
      <ConnectionsView />
    </PageMain>
  )
}
