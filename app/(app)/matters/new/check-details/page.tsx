import type { Metadata } from "next"
import { Suspense } from "react"

import { CheckDetailsView } from "@/components/check-details/CheckDetailsView"
import { PageMain } from "@/components/layout/PageMain"

export const metadata: Metadata = { title: "Check details" }

export default function CheckDetailsPage() {
  return (
    <PageMain className="gap-[26px] pb-12">
      <Suspense>
        <CheckDetailsView />
      </Suspense>
    </PageMain>
  )
}
