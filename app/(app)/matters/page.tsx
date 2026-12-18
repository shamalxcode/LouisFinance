import type { Metadata } from "next"
import { PageHeader } from "@/components/layout/PageHeader"
import { PageMain } from "@/components/layout/PageMain"
import { MattersView } from "@/components/matters/MattersView"
import { ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { ROUTES } from "@/lib/routes"

export const metadata: Metadata = { title: "Matters" }

export default function MattersPage() {
  return (
    <PageMain className="gap-[26px] pb-14">
      <PageHeader
        title="Matters"
        action={
          <ButtonLink variant="primary" href={ROUTES.newMatter}>
            <Icon name="plus" />
            Start new matter
          </ButtonLink>
        }
      />
      <MattersView />
    </PageMain>
  )
}
