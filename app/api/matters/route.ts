import { guard, must, ok } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import type { MatterRow, MatterStatusName } from "@/lib/types"

interface Named {
  name: string
}
const nameOf = (v: unknown) => (v as Named | null)?.name ?? "Not chosen yet"

interface DocLite {
  id: number
  original_document_path: string | null
  is_deleted: boolean
}
const liveDocs = (v: unknown) => ((v as DocLite[] | null) ?? []).filter((d) => !d.is_deleted)

/**
 * Everything for the Matters table: real matters, plus saved drafts that have not become a
 * matter yet (a draft is promoted when its first document is uploaded).
 */
export function GET() {
  return guard(async () => {
    const [matters, drafts] = await Promise.all([
      db()
        .from("matter")
        .select(
          "id, matter_ref, matter_number, client_name, status, origin_draft_id, created_at, updated_at, matter_type(name), legal_status(name), product(name), matter_document(id, original_document_path, is_deleted)",
        )
        .order("created_at", { ascending: false }),
      db()
        .from("draft")
        .select("id, draft_ref, matter_number, saved_at, matter_type(name), legal_status(name), product(name), draft_file(id)")
        .eq("is_archived", false)
        .order("saved_at", { ascending: false }),
    ])

    const matterRows = must(matters) ?? []
    const draftRows = must(drafts) ?? []
    const promoted = new Set(matterRows.map((m) => m.origin_draft_id).filter((v): v is number => v !== null))

    const rows: MatterRow[] = [
      ...matterRows.map(
        (m): MatterRow => ({
          kind: "matter",
          rawId: m.id,
          draftId: m.origin_draft_id,
          name: m.client_name || "Name not read yet",
          ref: m.matter_number || m.matter_ref,
          type: nameOf(m.matter_type),
          legalStatus: nameOf(m.legal_status),
          product: nameOf(m.product),
          status: m.status as MatterStatusName,
          hasDocuments: liveDocs(m.matter_document).length > 0,
          hasBundle: liveDocs(m.matter_document).some((d) => d.original_document_path !== null),
          updatedAt: m.updated_at ?? m.created_at,
        }),
      ),
      ...draftRows
        .filter((d) => !promoted.has(d.id))
        .map(
          (d): MatterRow => ({
            kind: "draft",
            rawId: d.id,
            draftId: d.id,
            name: "Name not read yet",
            ref: d.matter_number || d.draft_ref,
            type: nameOf(d.matter_type),
            legalStatus: nameOf(d.legal_status),
            product: nameOf(d.product),
            status: "Draft",
            hasDocuments: ((d.draft_file as unknown[] | null) ?? []).length > 0,
            hasBundle: false,
            updatedAt: d.saved_at,
          }),
        ),
    ]

    rows.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    const res = ok(rows)
    res.headers.set("Cache-Control", "no-store")
    return res
  })
}
