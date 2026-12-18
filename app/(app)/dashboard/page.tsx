import type { Metadata } from "next"
import { DashboardView } from "@/components/dashboard/DashboardView"
import { PageHeader } from "@/components/layout/PageHeader"
import { PageMain } from "@/components/layout/PageMain"
import { ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { DRAFT_COUNT, TOTAL_MATTERS, STAGES } from "@/data/dashboard"
import { ROUTES } from "@/lib/routes"

export const metadata: Metadata = { title: "Dashboard" }

export default function DashboardPage() {
  const pending = STAGES[1].count

  return (
    <PageMain>
      <PageHeader
        title={`${pending} of your ${TOTAL_MATTERS} matters are waiting on an evaluator`}
        description={`This year to 15 December. ${DRAFT_COUNT} drafts are still with you.`}
        action={
          <ButtonLink variant="primary" href={ROUTES.newMatter}>
            <Icon name="plus" />
            Start new matter
          </ButtonLink>
        }
      />
      <DashboardView />
    </PageMain>
  )
}
