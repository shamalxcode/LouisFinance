"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useMemo, useRef, useState, useEffect } from "react"

import { PageBack } from "@/components/layout/PageBack"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button, ButtonLink } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TextLink } from "@/components/ui/text-link"
import { useFetch } from "@/hooks/use-fetch"
import { useMatterUpload } from "@/hooks/use-matter-upload"
import { api } from "@/lib/api/client"
import { buildChecklist } from "@/lib/checklist"
import { checkDetailsHref } from "@/data/matters"
import { ROUTES } from "@/lib/routes"
import type { Draft, DraftDocuments, Lookups, RequiredDocument } from "@/lib/types"
import { DocumentChecklist } from "./DocumentChecklist"
import { DocumentDesk } from "./DocumentDesk"
import { ReadDocuments } from "./ReadDocuments"

const SAVED_MS = 2200

/** Step 2 of a new matter: loads the saved draft and its checklist, then shows the document desk. */
export function AddDocumentsView() {
  // Read from the address on every render, never remembered: this page can be mounted before the
  // address has its ?draft=, and going to ?draft=8 afterwards reuses that same page.
  const params = useSearchParams()
  const parsed = Number.parseInt(params.get("draft") ?? "", 10)
  const draftId = Number.isInteger(parsed) && parsed > 0 ? parsed : null

  const draft = useFetch<Draft>(draftId ? `/api/drafts/${draftId}` : null)
  const lookups = useFetch<Lookups>("/api/lookups")

  const d = draft.data
  const requirements = useFetch<RequiredDocument[]>(
    d?.legalStatusId
      ? `/api/document-requirements?legalStatusId=${d.legalStatusId}${d.matterTypeId ? `&matterTypeId=${d.matterTypeId}` : ""}`
      : null,
  )

  if (draftId === null) {
    return (
      <Notice title="Start a matter first" action={<ButtonLink variant="primary" href={ROUTES.newMatter}>Start a new matter</ButtonLink>}>
        Documents are added to a matter. Answer the questions first and come back here.
      </Notice>
    )
  }

  const error = draft.error ?? lookups.error ?? requirements.error
  if (error) {
    return (
      <Notice title="We couldn't load this matter" action={<Button onClick={() => location.reload()}>Try again</Button>}>
        {error}
      </Notice>
    )
  }
  if (!d || !lookups.data) return <DesksSkeleton />
  if (!d.legalStatusId) {
    return (
      <Notice
        title="Choose the legal status first"
        action={<ButtonLink variant="primary" href={`${ROUTES.newMatter}?draft=${d.id}`}>Go back to the questions</ButtonLink>}
      >
        The documents you need depend on the legal status of the matter.
      </Notice>
    )
  }
  if (requirements.loading || !requirements.data) return <DesksSkeleton />

  const nameOf = (list: Lookups["matterTypes"], id: number | null) => list.find((o) => o.id === id)?.name ?? "Matter"
  return (
    <DocumentsDesk
      key={d.id}
      draft={d}
      type={nameOf(lookups.data.matterTypes, d.matterTypeId)}
      legal={nameOf(lookups.data.legalStatuses, d.legalStatusId)}
      required={requirements.data}
    />
  )
}

function DocumentsDesk({ draft, type, legal, required }: { draft: Draft; type: string; legal: string; required: RequiredDocument[] }) {
  const router = useRouter()
  const [saved, setSaved] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  // Documents already read (from this visit or an earlier one). Reloaded whenever a file finishes.
  const found = useFetch<DraftDocuments>(`/api/drafts/${draft.id}/documents`)
  const upload = useMatterUpload(draft.id, found.reload)
  const readFailed = upload.items.some((item) => item.stage === "Could not read this file")

  useEffect(() => {
    if (found.data?.status === "Failed" || readFailed) router.replace(ROUTES.matters)
  }, [found.data?.status, readFailed, router])
  const documents = useMemo(() => found.data?.documents ?? [], [found.data])
  const checklist = useMemo(() => buildChecklist(required, documents), [required, documents])
  const editable = found.data?.status !== "Submitted"

  const addOne = (file: File, slotId?: number, replaceDocumentId?: number) =>
    void upload.addFiles([file], slotId, replaceDocumentId)
  const title =
    found.data?.status === "Submitted"
      ? "Submitted"
      : found.data?.status === "Failed"
        ? "Reading failed"
      : upload.busy
        ? "Reading your documents"
        : checklist.complete
          ? "Every document is in"
          : documents.length > 0
            ? "A few documents still to upload"
            : "Add the documents"

  const saveDraft = async () => {
    setProblem(null)
    try {
      await api<Draft>("/api/drafts", {
        method: "POST",
        body: {
          id: draft.id,
          matterNumber: draft.matterNumber,
          matterTypeId: draft.matterTypeId,
          legalStatusId: draft.legalStatusId,
          productId: draft.productId,
          claimantCategory: draft.claimantCategory,
          stage: "Upload",
        },
      })
      setSaved(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setSaved(false), SAVED_MS)
    } catch (e) {
      setProblem((e as Error).message)
    }
  }

  if (found.loading || found.data?.status === "Failed" || readFailed) return <DesksSkeleton />

  return (
    <div className="flex min-h-full flex-1 flex-col gap-3">
      <PageHeader
        className="shrink-0 [&>div]:gap-2"
        title={title}
        description={
          <>
            {type}, {legal}.{" "}
            <TextLink href={`${ROUTES.newMatter}?draft=${draft.id}`} className="font-normal">
              Change
            </TextLink>
          </>
        }
      />
      <div className="flex min-w-0 flex-1 flex-col gap-6 lg:min-h-0 lg:flex-row lg:items-stretch lg:gap-x-8 xl:gap-x-10">
        <div className="flex min-h-[320px] min-w-0 flex-1 flex-col gap-2 lg:flex-[1.75_1_420px]">
          <DocumentDesk
            className="min-h-[280px]"
            items={upload.items}
            documentCount={documents.length}
            onFiles={(files) => void upload.addFiles(files)}
            onRetry={upload.retry}
            onDismiss={upload.dismiss}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {documents.length > 0 && !upload.busy ? (
              <ButtonLink variant="primary" href={checkDetailsHref(draft.id)}>
                Check the details
              </ButtonLink>
            ) : (
              <Button disabled>Check the details</Button>
            )}
            {editable && <Button onClick={saveDraft}>{saved ? "Draft saved" : "Save draft"}</Button>}
            <span className="text-sm text-subtle">
              Open a document with View, or choose a new file with Browse.
            </span>
          </div>
          {(problem || found.error) && (
            <p role="alert" className="shrink-0 text-[15px] text-red-700">
              {problem ?? found.error}
            </p>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-6 lg:min-h-0 lg:flex-[1_1_280px] lg:overflow-y-auto">
          <DocumentChecklist checklist={checklist} busy={upload.busy} onBrowse={addOne} />
          <ReadDocuments
            documents={checklist.extras}
            busy={upload.busy}
            onBrowse={(file, id) => addOne(file, checklist.extras.find((d) => d.id === id)?.slotId ?? undefined, id)}
          />
        </aside>
      </div>
    </div>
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

function DesksSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4" aria-busy="true" aria-label="Loading the documents">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="flex min-h-0 flex-1 items-stretch gap-x-10">
        <div className="flex min-h-0 min-w-0 flex-[1.75_1_480px] flex-col gap-3" aria-hidden="true">
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-2xl bg-navy px-8">
            <div className="flex w-full max-w-sm flex-col items-center gap-3 rounded-[10px] border-2 border-dashed border-[#6f8dc0] px-8 py-10">
              <Skeleton tone="onDark" className="h-6 w-48" />
              <Skeleton tone="onDark" className="h-3 w-64 max-w-full" />
              <Skeleton tone="onDark" className="h-3 w-40" />
              <Skeleton tone="onDark" className="mt-2 h-11 w-36 rounded-full" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-11 w-40 rounded-full" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
        </div>
        <div className="flex min-h-0 min-w-0 flex-[1_1_330px] flex-col overflow-hidden" aria-hidden="true">
          <Skeleton className="mb-3 h-6 w-48" />
          {["w-3/4", "w-2/3", "w-4/5", "w-1/2", "w-3/5"].map((width) => (
            <div key={width} className="flex items-center gap-3.5 border-t border-line py-4">
              <Skeleton className="size-6 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton className={`h-4 ${width}`} />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
