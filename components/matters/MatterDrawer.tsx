import { ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { iconSquareClass } from "@/components/ui/pagination"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { addDocumentsHref, checkDetailsHref, editAnswersHref, type Matter } from "@/data/matters"
import { StatusTag } from "@/components/matters/StatusTag"
import { ROUTES } from "@/lib/routes"

interface MatterDrawerProps {
  matter: Matter | null
  onClose: () => void
}

/** Slide-over with the key facts of one matter. */
export function MatterDrawer({ matter, onClose }: MatterDrawerProps) {
  const submitted = matter?.status === "Submitted"

  return (
    <Sheet open={matter !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-6 px-8 pt-6 pb-6" aria-label="Matter details">
        {matter && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="pt-2">
                <SheetTitle className="text-[26px] tracking-[-0.01em]">{matter.name}</SheetTitle>
                <SheetDescription>{matter.ref}</SheetDescription>
              </div>
              <SheetClose aria-label="Close" className={iconSquareClass}>
                <Icon name="close" />
              </SheetClose>
            </div>

            <dl className="m-0 grid grid-cols-[9em_minmax(0,1fr)] gap-x-4 gap-y-3">
              <dt className="text-subtle">Where it is</dt>
              <dd className="m-0"><StatusTag status={matter.status} /></dd>
              <dt className="text-subtle">Matter type</dt>
              <dd className="m-0">{matter.type}</dd>
              <dt className="text-subtle">Product</dt>
              <dd className="m-0">{matter.product}</dd>
              <dt className="text-subtle">Legal status</dt>
              <dd className="m-0">{matter.legalStatus}</dd>
              <dt className="text-subtle">Came in as</dt>
              <dd className="m-0">{matter.source}</dd>
              <dt className="text-subtle">Last updated</dt>
              <dd className="m-0">
                {matter.date} 2026, {matter.time}
              </dd>
            </dl>

            {matter.status !== "Failed" && (
            <div className="mt-auto flex flex-col gap-2.5">
              {!submitted ? (
                <>
                  <ButtonLink variant="primary" href={addDocumentsHref(matter)}>
                    {matter.status === "Failed" ? "Try again" : "Continue this draft"}
                  </ButtonLink>
                  {matter.kind === "draft" && <ButtonLink href={editAnswersHref(matter)}>Change the answers</ButtonLink>}
                  {matter.draftId !== null && matter.source !== "Not added yet" && (
                    <ButtonLink href={checkDetailsHref(matter.draftId)}>Check the details</ButtonLink>
                  )}
                </>
              ) : (
                <>
                  <ButtonLink variant="primary" href={addDocumentsHref(matter)}>
                    View documents
                  </ButtonLink>
                  {matter.draftId !== null && (
                    <ButtonLink href={checkDetailsHref(matter.draftId)}>Check the details</ButtonLink>
                  )}
                </>
              )}
              <ButtonLink href={ROUTES.auditLog}>See who changed what</ButtonLink>
            </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
