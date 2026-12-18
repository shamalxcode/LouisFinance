"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { Select, TextInput } from "@/components/ui/field"
import { RadioCard } from "@/components/ui/radio-card"
import { Skeleton } from "@/components/ui/skeleton"
import { TextLink } from "@/components/ui/text-link"
import { CLAIMANTS } from "@/data/new-matter"
import { useFetch } from "@/hooks/use-fetch"
import { api } from "@/lib/api/client"
import { ROUTES } from "@/lib/routes"
import type { Draft, Lookups, Option, RequiredDocument } from "@/lib/types"
import { DocumentsNeededPanel } from "./DocumentsNeededPanel"

const SAVED_MS = 2200

const nameOf = (options: Option[], id: number | null | undefined) => options.find((o) => o.id === id)?.name ?? ""
const idOf = (options: Option[], name: string) => options.find((o) => o.name === name)?.id ?? null

/**
 * "Start a new matter": the questions on the left, the documents checklist on the right.
 *
 * Pages stay mounted after you leave them, and a page can be mounted before its address is known, so
 * a fresh visit must not reuse an old form: `bfcacheId` gives each fresh navigation its own form.
 */
export function NewMatterForm() {
  const { bfcacheId } = useRouter()
  return <NewMatterFormInner key={bfcacheId} />
}

let tokenCounter = 0

function NewMatterFormInner() {
  const params = useSearchParams()
  const parsed = Number.parseInt(params.get("draft") ?? "", 10)
  const urlDraft = Number.isInteger(parsed) && parsed > 0 ? parsed : null

  // The draft this form created itself. Saving rewrites the address to ?draft=<id>, and that must not
  // reload (and so reset) the form that is already on screen.
  const [ownId, setOwnId] = useState<number | null>(null)
  const [token] = useState(() => `form-${tokenCounter++}`)
  if (ownId !== null && urlDraft !== null && urlDraft !== ownId) setOwnId(null)
  const isOwn = urlDraft === null || urlDraft === ownId

  const lookups = useFetch<Lookups>("/api/lookups")
  const draft = useFetch<Draft>(!isOwn && urlDraft !== null ? `/api/drafts/${urlDraft}` : null)

  const error = lookups.error ?? draft.error
  if (error) {
    return (
      <div role="alert" className="rounded-xl border border-field bg-white px-6 py-5">
        <h2 className="text-[20px]">We couldn&apos;t load the form</h2>
        <p className="pt-1 text-subtle">{error}</p>
        <Button className="mt-4" onClick={() => (lookups.error ? lookups.reload() : draft.reload())}>
          Try again
        </Button>
      </div>
    )
  }
  if (!lookups.data || draft.loading) return <FormSkeleton />

  // A different draft in the address gets a different form (so its answers load); our own keeps its form.
  return (
    <MatterForm
      key={isOwn ? token : `draft-${urlDraft}`}
      lookups={lookups.data}
      initial={draft.data ?? null}
      onCreated={setOwnId}
    />
  )
}

function FormSkeleton() {
  const fields = ["Matter type", "Legal status", "Finance product"]
  return (
    <div className="flex flex-wrap items-start gap-x-16 gap-y-10" aria-busy="true" aria-label="Loading the form">
      <div className="flex min-w-0 flex-[1.7_1_500px] flex-col gap-7" aria-hidden="true">
        {fields.map((label) => (
          <div key={label} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-11 w-full rounded-[10px]" />
          </div>
        ))}
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-36" />
          <div className="grid grid-cols-3 gap-3">
            <Skeleton className="h-[72px] rounded-[10px]" />
            <Skeleton className="h-[72px] rounded-[10px]" />
            <Skeleton className="h-[72px] rounded-[10px]" />
          </div>
        </div>
        <Skeleton className="h-11 w-36 rounded-full" />
      </div>
      <aside className="min-w-0 flex-[1_1_320px] rounded-[14px] bg-navy px-8 py-8" aria-hidden="true">
        <Skeleton tone="onDark" className="h-6 w-48" />
        <Skeleton tone="onDark" className="mt-3 h-4 w-56" />
        <div className="mt-6 flex flex-col">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3.5 border-t border-navy-line py-4">
              <Skeleton tone="onDark" className="size-5 rounded" />
              <Skeleton tone="onDark" className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </aside>
    </div>
  )
}

function MatterForm({
  lookups,
  initial,
  onCreated,
}: {
  lookups: Lookups
  initial: Draft | null
  onCreated: (id: number) => void
}) {
  const router = useRouter()

  const [draftId, setDraftId] = useState<number | null>(initial?.id ?? null)
  const [type, setType] = useState(nameOf(lookups.matterTypes, initial?.matterTypeId))
  const [reference, setReference] = useState(initial?.matterNumber ?? "")
  const [legal, setLegal] = useState(nameOf(lookups.legalStatuses, initial?.legalStatusId))
  const [claimant, setClaimant] = useState(Math.max(0, CLAIMANTS.findIndex((c) => c.category === initial?.claimantCategory)))
  const [product, setProduct] = useState(nameOf(lookups.products, initial?.productId))

  const [busy, setBusy] = useState<"save" | "next" | null>(null)
  const [saved, setSaved] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const matterTypeId = idOf(lookups.matterTypes, type)
  const legalStatusId = idOf(lookups.legalStatuses, legal)
  const productId = idOf(lookups.products, product)

  // Documents needed: decided by the database from the legal status (and matter type).
  const requirementsUrl =
    legalStatusId === null
      ? null
      : `/api/document-requirements?legalStatusId=${legalStatusId}${matterTypeId === null ? "" : `&matterTypeId=${matterTypeId}`}`
  const requirements = useFetch<RequiredDocument[]>(requirementsUrl)

  // Is the matter number already used? Checked a moment after typing stops.
  const number = reference.trim()
  const [numberCheck, setNumberCheck] = useState<{ number: string; taken: boolean } | null>(null)
  useEffect(() => {
    if (!number) return
    let live = true
    const t = setTimeout(() => {
      api<{ taken: boolean }>(`/api/matters/check-number?number=${encodeURIComponent(number)}&draft=${draftId ?? ""}`)
        .then((r) => live && setNumberCheck({ number, taken: r.taken }))
        .catch(() => undefined)
    }, 400)
    return () => {
      live = false
      clearTimeout(t)
    }
  }, [number, draftId])
  const duplicate = number !== "" && numberCheck?.number === number && numberCheck.taken

  const complete = matterTypeId !== null && legalStatusId !== null && productId !== null && !duplicate

  /** Saves the answers (creating the draft the first time) and returns its id. */
  const persist = async (stage: "Wizard" | "Upload") => {
    const saved = await api<Draft>("/api/drafts", {
      method: "POST",
      body: {
        id: draftId ?? undefined,
        matterNumber: reference,
        matterTypeId,
        legalStatusId,
        productId,
        claimantCategory: CLAIMANTS[claimant].category,
        stage,
      },
    })
    if (draftId === null) {
      setDraftId(saved.id)
      onCreated(saved.id)
      // Keep the address in step so a refresh (or the Matters list) resumes this draft.
      window.history.replaceState(null, "", `${ROUTES.newMatter}?draft=${saved.id}`)
    }
    return saved.id
  }

  const run = async (kind: "save" | "next") => {
    setBusy(kind)
    setProblem(null)
    try {
      const id = await persist(kind === "next" ? "Upload" : "Wizard")
      if (kind === "next") {
        router.push(`${ROUTES.addDocuments}?draft=${id}`)
        return
      }
      setSaved(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setSaved(false), SAVED_MS)
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex flex-wrap items-start gap-x-16 gap-y-10">
      <div className="flex min-w-0 flex-[1.7_1_500px] flex-col gap-8">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-6">
          <div className="flex flex-col gap-[7px]">
            <label htmlFor="matter-type" className="font-semibold">
              What kind of matter is it?
            </label>
            <Select
              id="matter-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              placeholder="Choose a matter type"
              options={lookups.matterTypes.map((o) => o.name)}
            />
          </div>
          <div className="flex flex-col gap-[7px]">
            <label htmlFor="reference" className="font-semibold">
              Your reference <span className="font-normal text-subtle">(matter number)</span>
            </label>
            <TextInput
              id="reference"
              placeholder="Your own file number"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              aria-invalid={duplicate}
              aria-describedby="reference-help"
              className={duplicate ? "border-red-700 px-3.5" : "px-3.5"}
            />
            <p id="reference-help" className={duplicate ? "text-[15px] text-red-700" : "text-[15px] text-subtle"}>
              {duplicate
                ? "This matter number is already in use. Please use a different one."
                : "Your own file or matter number. It must be unique."}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-[7px]">
          <label htmlFor="legal-status" className="font-semibold">
            Legal Status
          </label>
          <Select
            id="legal-status"
            value={legal}
            onChange={(e) => setLegal(e.target.value)}
            placeholder="Choose the legal status"
            options={lookups.legalStatuses.map((o) => o.name)}
          />
          <p className="text-[15px] text-subtle">
            This decides which documents you need. The list updates as you choose.
          </p>
        </div>

        <fieldset className="m-0 border-0 p-0">
          <legend className="pb-2.5 font-semibold">Who is claiming?</legend>
          <div className="flex flex-col gap-2.5">
            {CLAIMANTS.map((c, i) => (
              <RadioCard
                key={c.title}
                name="claimant"
                title={c.title}
                description={c.description}
                checked={claimant === i}
                onChange={() => setClaimant(i)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 border-0 p-0">
          <legend className="pb-2.5 font-semibold">Which finance product?</legend>
          <div className="flex flex-wrap gap-2">
            {lookups.products.map((p) => (
              <Chip key={p.id} active={product === p.name} onClick={() => setProduct(p.name)}>
                {p.name}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="flex flex-col gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary" disabled={!complete || busy !== null} onClick={() => run("next")}>
              {busy === "next" ? "Saving..." : "Upload documents"}
            </Button>
            <Button disabled={busy !== null} onClick={() => run("save")}>
              {busy === "save" ? "Saving..." : saved ? "Draft saved" : "Save draft"}
            </Button>
            <TextLink href={ROUTES.matters} className="px-2.5 leading-11 font-normal">
              Cancel
            </TextLink>
          </div>
          {!complete && !duplicate && (
            <p className="text-[15px] text-subtle">Choose the matter type, legal status and finance product to continue.</p>
          )}
          {saved && (
            <p role="status" className="text-[15px] text-subtle">
              Saved. You can pick it up again under Matters, in Draft.
            </p>
          )}
          {problem && (
            <p role="alert" className="text-[15px] text-red-700">
              {problem}
            </p>
          )}
        </div>
      </div>

      <DocumentsNeededPanel
        documents={requirements.data}
        loading={requirements.loading}
        error={requirements.error}
      />
    </div>
  )
}
