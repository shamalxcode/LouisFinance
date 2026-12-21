"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"

import { PageBack } from "@/components/layout/PageBack"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button, ButtonLink } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TextLink } from "@/components/ui/text-link"
import { CONFIDENCE_THRESHOLD, fieldNeedsCheck, useDocumentReview } from "@/hooks/use-document-review"
import { useFetch } from "@/hooks/use-fetch"
import { api } from "@/lib/api/client"
import { buildChecklist } from "@/lib/checklist"
import { ROUTES } from "@/lib/routes"
import type { Draft, DraftDocuments, Lookups, MatterStatusName, RequiredDocument } from "@/lib/types"
import { DocumentTabs } from "./DocumentTabs"
import { DocumentViewer } from "./DocumentViewer"
import { FieldEditor } from "./FieldEditor"
import { FieldRow } from "./FieldRow"

/** Step 3: check the values the AI read against the real document. */
export function CheckDetailsView() {
  const { bfcacheId } = useRouter()
  return <CheckDetailsInner key={bfcacheId} />
}

function CheckDetailsInner() {
  const params = useSearchParams()
  const router = useRouter()
  const parsed = Number.parseInt(params.get("draft") ?? "", 10)
  const draftId = Number.isInteger(parsed) && parsed > 0 ? parsed : null

  const draft = useFetch<Draft>(draftId ? `/api/drafts/${draftId}` : null)
  const lookups = useFetch<Lookups>("/api/lookups")
  const found = useFetch<DraftDocuments>(draftId ? `/api/drafts/${draftId}/documents` : null)

  useEffect(() => {
    if (found.data?.status === "Failed") router.replace(ROUTES.matters)
  }, [found.data?.status, router])

  const d = draft.data
  const requirements = useFetch<RequiredDocument[]>(
    d?.legalStatusId
      ? `/api/document-requirements?legalStatusId=${d.legalStatusId}${d.matterTypeId ? `&matterTypeId=${d.matterTypeId}` : ""}`
      : null,
  )

  if (draftId === null) {
    return (
      <Notice title="Open a matter first" action={<ButtonLink variant="primary" href={ROUTES.matters}>Go to Matters</ButtonLink>}>
        Details are checked on a matter that already has documents.
      </Notice>
    )
  }

  const error = draft.error ?? lookups.error ?? found.error ?? requirements.error
  if (error) {
    return (
      <Notice title="We couldn't load this matter" action={<Button onClick={() => location.reload()}>Try again</Button>}>
        {error}
      </Notice>
    )
  }
  if (!d || !lookups.data || found.loading || !found.data || found.data.status === "Failed") return <ReviewSkeleton />
  if (!found.data.matterId || found.data.documents.length === 0) {
    return (
      <Notice
        title="Upload the documents first"
        action={<ButtonLink variant="primary" href={`${ROUTES.addDocuments}?draft=${d.id}`}>Upload documents</ButtonLink>}
      >
        There is nothing to check until the documents have been read.
      </Notice>
    )
  }
  if (requirements.loading || !requirements.data) return <ReviewSkeleton />

  const nameOf = (list: Lookups["matterTypes"], id: number | null) => list.find((o) => o.id === id)?.name ?? "Matter"
  return (
    <ReviewDesk
      draft={d}
      type={nameOf(lookups.data.matterTypes, d.matterTypeId)}
      legal={nameOf(lookups.data.legalStatuses, d.legalStatusId)}
      matterId={found.data.matterId}
      status={found.data.status}
      documents={found.data.documents}
      required={requirements.data}
      onReload={found.reload}
    />
  )
}

function ReviewDesk({
  draft,
  type,
  legal,
  matterId,
  status,
  documents,
  required,
  onReload,
}: {
  draft: Draft
  type: string
  legal: string
  matterId: number
  status: MatterStatusName | null
  documents: DraftDocuments["documents"]
  required: RequiredDocument[]
  onReload: () => void
}) {
  const editable = status === "Draft" || status === "Failed"
  const review = useDocumentReview(documents, onReload)
  const checklist = useMemo(() => buildChecklist(required, documents), [required, documents])
  const router = useRouter()
  const pathname = usePathname()
  const seenPath = useRef(pathname)
  const [submitting, setSubmitting] = useState(false)
  const [submitMsg, setSubmitMsg] = useState<string | null>(null)

  const active = review.active
  const fields = active?.fields ?? []
  const open = review.openField
  const needs = (f: (typeof fields)[number]) => fieldNeedsCheck(f)
  const confirmedCount = fields.filter((f) => f.confirmed).length
  const ready = checklist.reviewed

  const toConfirm = checklist.rows.filter(
    (r) => (r.group === "always" || r.group === "one_of") && r.document && !r.document.confirmed,
  )

  const title =
    status === "Submitted"
      ? "Submitted"
      : status === "Failed"
        ? "This matter failed"
        : ready
        ? "Everything is checked"
        : review.remaining === 1
          ? "1 detail needs your eye"
          : review.remaining > 0
            ? `${review.remaining} details need your eye`
            : toConfirm.length > 0
              ? toConfirm.length === 1
                ? "1 document still to confirm"
                : `${toConfirm.length} documents still to confirm`
              : "Check the details"

  const reasonFor = (f: (typeof fields)[number]) => {
    if (!needs(f)) return null
    if (!f.value?.trim()) return "Nothing was read for this. Type it in if it is on the page."
    if (f.confidence !== null && f.confidence < CONFIDENCE_THRESHOLD)
      return `The reader was only ${Math.round(f.confidence)}% sure.`
    return null
  }

  const submit = async () => {
    setSubmitting(true)
    setSubmitMsg(null)
    try {
      await api(`/api/matters/${matterId}/submit`, { method: "POST", body: { action: "submit" } })
      router.push(ROUTES.matters)
    } catch (e) {
      try {
        const latest = await api<DraftDocuments>(`/api/drafts/${draft.id}/documents`)
        if (latest.status === "Failed") {
          router.replace(ROUTES.matters)
          return
        }
      } catch {
        // Show the submit error if the matter status cannot be read.
      }
      setSubmitMsg((e as Error).message)
      setSubmitting(false)
    }
  }

  useEffect(() => {
    if (status === "Submitted") setSubmitting(false)
  }, [status])

  useEffect(() => {
    if (seenPath.current === pathname) return
    seenPath.current = pathname
    setSubmitting(false)
  }, [pathname])

  useEffect(() => {
    if (!submitting) return
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const block = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    const types = ["keydown", "keyup", "keypress", "click", "auxclick", "contextmenu", "pointerdown", "pointerup"] as const
    for (const type of types) window.addEventListener(type, block, true)
    return () => {
      for (const type of types) window.removeEventListener(type, block, true)
    }
  }, [submitting])

  return (
    <>
      <div
        inert={submitting || undefined}
        aria-busy={submitting}
        className={`flex flex-col gap-[26px]${submitting ? " pointer-events-none" : ""}`}
      >
      <PageHeader
        className="[&>div]:gap-2"
        title={title}
        description={
          <>
            {draft.matterNumber || draft.ref}, {type}, {legal}.{" "}
            <TextLink href={`${ROUTES.addDocuments}?draft=${draft.id}`} className="font-normal">
              Documents
            </TextLink>
          </>
        }
        action={
          <div className="flex flex-wrap items-center gap-3">
            {status === "Submitted" ? (
              <Button disabled>Submitted</Button>
            ) : ready && editable ? (
              <Button variant="primary" disabled={submitting} onClick={() => void submit()}>
                {submitting ? "Submitting…" : "Submit"}
              </Button>
            ) : (
              <Button disabled>Submit</Button>
            )}
          </div>
        }
      />

      <DocumentTabs
        documents={documents}
        activeId={active?.id ?? null}
        confirmIds={new Set(toConfirm.map((r) => r.document!.id))}
        onSelect={(id) => {
          review.selectDocument(id)
          const doc = documents.find((d) => d.id === id)
          const first = doc?.fields.find(fieldNeedsCheck)
          if (first && editable) review.selectField(first)
        }}
      />

      <div className="flex min-w-0 flex-wrap items-start gap-x-11 gap-y-8">
        <DocumentViewer document={active} focusPage={open?.page ?? null} />

        <section aria-label="Details read from the document" className="flex min-w-0 flex-[1_1_400px] flex-col gap-3.5">
          {editable && review.pending.length === 0 && toConfirm.length > 0 && (
            <div className="rounded-xl border border-brand bg-brand-wash px-4 py-3">
              <p className="font-semibold">Confirm these before Submit</p>
              <p className="pt-0.5 text-sm text-subtle">
                Open each one, then click <b>Confirm this document</b> at the bottom. Extra documents do not block
                submitting.
              </p>
              <ul className="m-0 mt-2 list-none p-0">
                {toConfirm.map((r) => (
                  <li key={r.key} className="border-t border-[#c5d4ef]">
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-3 px-0 py-2 text-left font-semibold hover:underline"
                      onClick={() => r.document && review.selectDocument(r.document.id)}
                    >
                      <span>{r.title}</span>
                      <span className="text-sm font-semibold text-brand">Open</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {active && (
            <>
              <div className="flex flex-col gap-2.5">
                <div className="flex justify-between gap-3">
                  <h2>{active.confirmed ? "Confirmed" : "Details from this document"}</h2>
                  <span className="text-subtle">
                    {confirmedCount} of {fields.length || 0}
                  </span>
                </div>
                {fields.length > 0 && (
                  <div className="h-2 overflow-hidden rounded bg-[#e1e5ec]">
                    <span
                      className="block h-2 bg-success transition-[width] duration-500 ease-out"
                      style={{ width: `${fields.length ? (confirmedCount / fields.length) * 100 : 0}%` }}
                    />
                  </div>
                )}
              </div>

              <div>
                {fields.length === 0 && (
                  <p className="border-t border-line pt-3 text-subtle">No values were read from this document.</p>
                )}
                {fields.map((f) =>
                  open?.id === f.id ? (
                    <FieldEditor
                      key={f.id}
                      label={f.label}
                      aiValue={f.aiValue}
                      confidence={f.confidence}
                      page={f.page}
                      reason={reasonFor(f)}
                      needsCheck={needs(f)}
                      draft={review.draft}
                      changed={review.draft.trim() !== (f.value ?? "").trim()}
                      busy={review.busy}
                      onDraft={review.setDraft}
                      onConfirm={() => void review.saveField()}
                      onClose={review.closeField}
                    />
                  ) : (
                    <FieldRow
                      key={f.id}
                      label={f.label}
                      value={f.value ?? ""}
                      confidence={f.confidence}
                      page={f.page}
                      previousValue={f.confirmed && f.value !== f.aiValue ? (f.aiValue ?? undefined) : undefined}
                      needsCheck={needs(f)}
                      confirmed={f.confirmed}
                      onOpen={() => {
                        if (editable) review.selectField(f)
                      }}
                    />
                  ),
                )}
              </div>

              {editable && !active.confirmed && (
                <div className="border-t border-line pt-4">
                  <Button variant="primary" disabled={review.busy} onClick={() => void review.confirmDocument()}>
                    Confirm this document
                  </Button>
                </div>
              )}
            </>
          )}

          {(review.problem || submitMsg) && (
            <p role="alert" className={`text-[15px] ${review.problem ? "text-red-700" : "text-subtle"}`}>
              {review.problem ?? submitMsg}
            </p>
          )}
        </section>
      </div>
      </div>
      {submitting && <div className="fixed inset-0 z-[80]" aria-hidden="true" />}
    </>
  )
}

function Notice({ title, action, children }: { title: string; action: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex max-w-xl flex-col items-start gap-4 rounded-xl border border-field bg-white px-6 py-6">
      <div className="flex w-full items-center justify-between gap-4">
        <h1>{title}</h1>
        <PageBack />
      </div>
      <p className="text-subtle">{children}</p>
      {action}
    </div>
  )
}

function ReviewSkeleton() {
  const fields = ["w-24", "w-32", "w-28", "w-36", "w-20", "w-40"]
  return (
    <div className="flex flex-col gap-7" aria-busy="true" aria-label="Loading the details">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9 w-64 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 w-36 rounded-full" />
        <Skeleton className="h-10 w-28 rounded-full" />
        <Skeleton className="h-10 w-32 rounded-full" />
      </div>

      <div className="flex min-w-0 flex-wrap items-start gap-x-11 gap-y-8">
        <section className="flex min-w-0 flex-[1.12_1_460px] flex-col gap-3" aria-hidden="true">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-8 w-[72px] rounded-full" />
          </div>
          <div className="flex h-[640px] justify-center rounded-[14px] bg-[#e7ebf1] p-6">
            <div className="flex h-full w-full max-w-[480px] flex-col gap-3.5 rounded-md bg-white px-8 py-9 shadow-[0_8px_24px_rgba(12,26,50,0.08)]">
              <Skeleton className="mb-2 h-4 w-2/5" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-[92%]" />
              <Skeleton className="h-3 w-[78%]" />
              <Skeleton className="mt-5 h-4 w-1/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-[88%]" />
              <Skeleton className="h-3 w-[64%]" />
              <Skeleton className="mt-5 h-4 w-1/4" />
              <Skeleton className="h-3 w-[84%]" />
              <Skeleton className="h-3 w-3/5" />
              <Skeleton className="mt-5 h-4 w-2/5" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-[90%]" />
              <Skeleton className="h-3 w-[72%]" />
              <Skeleton className="mt-5 h-4 w-1/3" />
              <Skeleton className="h-3 w-[86%]" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </section>

        <section className="flex min-w-0 flex-[1_1_400px] flex-col" aria-hidden="true">
          {fields.map((width) => (
            <div key={width} className="flex items-center gap-4 border-b border-line-soft py-4">
              <Skeleton className={`h-4 ${width}`} />
              <Skeleton className="ml-auto h-4 w-36" />
              <Skeleton className="h-6 w-12 rounded-full" />
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
