import "server-only"

import { HttpError, maybe, must } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import { signedUrl } from "@/lib/storage"
import type { DocumentField, MatterDocumentView, MatterStatusName } from "@/lib/types"

interface FieldRow {
  id: number
  label: string
  ai_value: string | null
  value: string | null
  confidence: number | null
  page_number: number | null
  confirmed: boolean
}

interface DocRow {
  id: number
  matter_id: number
  document_type_id: number | null
  synaps_doctype_id: number | null
  file_name: string
  document_path: string | null
  pages: number | null
  page_numbers: number[] | null
  confidence: number | null
  status: string | null
  confirmed: boolean
  uploaded_at: string
  upload_duration_ms: number | null
  processing_duration_ms: number | null
  ai_tokens_used: number | null
  document_type: { name: string } | null
  matter_document_field: FieldRow[] | null
}

const num = (v: number | null) => (v === null || v === undefined ? null : Number(v))

const DOC_COLUMNS =
  "id, matter_id, document_type_id, synaps_doctype_id, file_name, document_path, pages, page_numbers, confidence, status, confirmed, uploaded_at, upload_duration_ms, processing_duration_ms, ai_tokens_used, document_type(name), matter_document_field(id, label, ai_value, value, confidence, page_number, confirmed)"

async function toView(r: DocRow, links: boolean): Promise<MatterDocumentView> {
  const fields: DocumentField[] = (r.matter_document_field ?? [])
    .sort((a, b) => a.id - b.id)
    .map((f) => ({
      id: f.id,
      label: f.label,
      aiValue: f.ai_value,
      value: f.value,
      confidence: f.confidence === null ? null : Number(f.confidence),
      page: f.page_number,
      confirmed: f.confirmed,
    }))
  return {
    id: r.id,
    name: r.file_name,
    documentTypeId: r.document_type_id,
    typeName: r.document_type?.name ?? null,
    slotId: r.synaps_doctype_id,
    pages: r.pages ?? 1,
    pageNumbers: r.page_numbers ?? [],
    confidence: r.confidence === null ? null : Number(r.confidence),
    status: r.status ?? "Analysed",
    confirmed: r.confirmed,
    uploadedAt: r.uploaded_at,
    uploadMs: num(r.upload_duration_ms),
    processingMs: num(r.processing_duration_ms),
    tokens: num(r.ai_tokens_used),
    viewUrl: links && r.document_path ? await signedUrl(r.document_path) : null,
    fields,
  }
}

/** Documents of a matter, oldest first, each with a fresh one-hour link to open it. */
export async function loadMatterDocuments(matterId: number, links = true): Promise<MatterDocumentView[]> {
  const rows = must(
    await db().from("matter_document").select(DOC_COLUMNS).eq("matter_id", matterId).eq("is_deleted", false).order("id"),
  )
  return Promise.all(((rows ?? []) as unknown as DocRow[]).map((r) => toView(r, links)))
}

export async function matterStatus(matterId: number): Promise<MatterStatusName> {
  const row = maybe(await db().from("matter").select("status").eq("id", matterId).maybeSingle())
  if (!row) throw new HttpError(404, "Matter not found.")
  return row.status as MatterStatusName
}

/** Documents may only be added, removed or corrected while the matter is still a "Draft". */
export async function assertEditable(matterId: number) {
  if ((await matterStatus(matterId)) !== "Draft") {
    throw new HttpError(409, "This matter has been sent for review, so its documents can no longer be changed.")
  }
}

/** The matter a document belongs to (404 if the document is missing or removed). */
export async function matterIdOfDocument(documentId: number): Promise<number> {
  const row = maybe(
    await db().from("matter_document").select("matter_id").eq("id", documentId).eq("is_deleted", false).maybeSingle(),
  )
  if (!row) throw new HttpError(404, "Document not found.")
  return row.matter_id as number
}

/** The matter a draft turned into, or null while it is still only a draft. */
export async function matterIdForDraft(draftId: number): Promise<number | null> {
  const row = maybe(await db().from("matter").select("id").eq("origin_draft_id", draftId).maybeSingle())
  return row ? (row.id as number) : null
}

/**
 * Makes the matter for a draft the first time a document is uploaded (later uploads reuse it).
 * The draft's answers are copied across, so the draft itself can be left alone.
 */
export async function ensureMatterForDraft(draftId: number): Promise<number> {
  const existing = await matterIdForDraft(draftId)
  if (existing !== null) return existing

  const draft = maybe(
    await db()
      .from("draft")
      .select("matter_number, matter_type_id, legal_status_id, product_id, claimant_category, is_minor_or_deceased")
      .eq("id", draftId)
      .maybeSingle(),
  )
  if (!draft) throw new Error("Draft not found")

  const res = await db()
    .from("matter")
    .insert({
      origin_draft_id: draftId,
      matter_number: draft.matter_number,
      matter_type_id: draft.matter_type_id,
      legal_status_id: draft.legal_status_id,
      product_id: draft.product_id,
      claimant_category: draft.claimant_category,
      is_minor_or_deceased: draft.is_minor_or_deceased,
      status: "Draft",
      source: "AI Matter",
    })
    .select("id")
    .single()

  if (res.error) {
    // 23505: another upload from the same draft created it a moment ago. Use that one.
    if (res.error.code === "23505") {
      const again = await matterIdForDraft(draftId)
      if (again !== null) return again
    }
    throw new Error(res.error.message)
  }
  return res.data.id as number
}
