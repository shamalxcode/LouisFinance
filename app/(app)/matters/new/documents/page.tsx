import type { Metadata } from "next"
import { Suspense } from "react"

import { AddDocumentsView } from "@/components/documents/AddDocumentsView"
import { PageMain } from "@/components/layout/PageMain"

export const metadata: Metadata = { title: "Upload documents" }

export default function AddDocumentsPage() {
  return (
    <PageMain className="min-h-0 flex-1 gap-4 overflow-hidden pb-4">
      {/* Reads ?draft=... from the address, which is only known at request time. */}
      <Suspense>
        <AddDocumentsView />
      </Suspense>
    </PageMain>
  )
}
