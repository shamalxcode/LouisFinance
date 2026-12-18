import "server-only"

import { db } from "@/lib/supabase/admin"
import { must } from "@/lib/api/http"
import type { ClaimantCategory, Draft } from "@/lib/types"

export const DRAFT_COLUMNS =
  "id, draft_ref, matter_number, matter_type_id, legal_status_id, product_id, claimant_category, stage, saved_at, draft_file(file_name, file_size, is_uploaded)"

interface DraftRow {
  id: number
  draft_ref: string
  matter_number: string | null
  matter_type_id: number | null
  legal_status_id: number | null
  product_id: number | null
  claimant_category: ClaimantCategory
  stage: string | null
  saved_at: string
  draft_file?: Array<{ file_name: string; file_size: number | null; is_uploaded: boolean }> | null
}

export function toDraft(r: DraftRow): Draft {
  return {
    id: r.id,
    ref: r.draft_ref,
    matterNumber: r.matter_number,
    matterTypeId: r.matter_type_id,
    legalStatusId: r.legal_status_id,
    productId: r.product_id,
    claimantCategory: r.claimant_category,
    stage: r.stage,
    savedAt: r.saved_at,
    files: (r.draft_file ?? []).map((f) => ({ fileName: f.file_name, fileSize: f.file_size, isUploaded: f.is_uploaded })),
  }
}

/** Escapes % and _ so a matter number is compared literally by `ilike`. */
const literal = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`)

/**
 * Is this matter number already used by another matter or by another (non-archived) draft?
 * Case-insensitive, ignores surrounding spaces. `ownDraftId` is excluded, and so is any matter
 * that was created from that draft.
 */
export async function isMatterNumberTaken(number: string, ownDraftId: number | null): Promise<boolean> {
  const value = number.trim()
  if (!value) return false

  let matters = db().from("matter").select("id", { count: "exact", head: true }).ilike("matter_number", literal(value))
  if (ownDraftId !== null) matters = matters.or(`origin_draft_id.is.null,origin_draft_id.neq.${ownDraftId}`)
  const m = await matters
  if (m.error) throw new Error(m.error.message)
  if ((m.count ?? 0) > 0) return true

  let drafts = db()
    .from("draft")
    .select("id", { count: "exact", head: true })
    .eq("is_archived", false)
    .ilike("matter_number", literal(value))
  if (ownDraftId !== null) drafts = drafts.neq("id", ownDraftId)
  const d = await drafts
  if (d.error) throw new Error(d.error.message)
  return (d.count ?? 0) > 0
}

export async function loadDraft(id: number): Promise<Draft | null> {
  const row = must(await db().from("draft").select(DRAFT_COLUMNS).eq("id", id).maybeSingle())
  return row ? toDraft(row as unknown as DraftRow) : null
}
