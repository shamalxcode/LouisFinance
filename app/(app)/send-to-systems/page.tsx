import type { Metadata } from "next"

import { PageMain } from "@/components/layout/PageMain"
import { SendToSystemsView } from "@/components/send-to-systems/SendToSystemsView"

export const metadata: Metadata = { title: "Send to systems" }

export default function SendToSystemsPage() {
  return (
    <PageMain className="gap-8 pb-14">
      <SendToSystemsView />
    </PageMain>
  )
}
