import type { Metadata } from "next"
import { Suspense } from "react"

import { PageHeader } from "@/components/layout/PageHeader"
import { PageMain } from "@/components/layout/PageMain"
import { NewMatterForm } from "@/components/new-matter/NewMatterForm"

export const metadata: Metadata = { title: "Start a new matter" }

export default function NewMatterPage() {
  return (
    <PageMain className="gap-9">
      <PageHeader
        className="[&>div]:gap-2"
        title="Start a new matter"
        description="Five answers, then upload the documents. You can change any of these later."
      />
      {/* The form reads ?draft=... from the address, which is only known at request time. */}
      <Suspense>
        <NewMatterForm />
      </Suspense>
    </PageMain>
  )
}
