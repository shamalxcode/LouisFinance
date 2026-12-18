import type { Metadata } from "next"

import { ClaimValueView } from "@/components/claim-value/ClaimValueView"
import { PageMain } from "@/components/layout/PageMain"

export const metadata: Metadata = { title: "Claim value" }

export default function ClaimValuePage() {
  return (
    <PageMain className="gap-9">
      <ClaimValueView />
    </PageMain>
  )
}
