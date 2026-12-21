import { guard, must, ok } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import { checkDetailsHref } from "@/data/matters"
import { ROUTES } from "@/lib/routes"

const SHOWN = 4

interface ResumeItem {
  name: string
  note: string
  href: string
}

interface FieldLite {
  confirmed: boolean
}
interface DocLite {
  is_deleted: boolean
  matter_document_field: FieldLite[] | FieldLite | null
}

const list = <T,>(v: T[] | T | null | undefined): T[] => (Array.isArray(v) ? v : v ? [v] : [])

function unchecked(docs: DocLite[]) {
  return docs
    .filter((d) => !d.is_deleted)
    .reduce((n, d) => n + list(d.matter_document_field).filter((f) => !f.confirmed).length, 0)
}

function documentsHref(draftId: number) {
  return `${ROUTES.addDocuments}?draft=${draftId}`
}

/** Drafts still with the user, newest first, for "Pick up where you left off". */
export function GET() {
  return guard(async () => {
    const [matters, drafts] = await Promise.all([
      db()
        .from("matter")
        .select(
          "id, client_name, matter_number, matter_ref, status, origin_draft_id, updated_at, created_at, matter_document(is_deleted, matter_document_field(confirmed))",
        )
        .in("status", ["Draft", "Failed"])
        .order("updated_at", { ascending: false }),
      db()
        .from("draft")
        .select("id, draft_ref, matter_number, saved_at, draft_file(id)")
        .eq("is_archived", false)
        .order("saved_at", { ascending: false }),
    ])

    const matterRows = must(matters) ?? []
    const draftRows = must(drafts) ?? []
    const promoted = new Set(
      ((must(await db().from("matter").select("origin_draft_id")) as { origin_draft_id: number | null }[] | null) ?? [])
        .map((m) => m.origin_draft_id)
        .filter((id): id is number => id !== null),
    )

    const openDrafts = draftRows.filter((d) => !promoted.has(d.id))
    const draftCount = matterRows.filter((m) => m.status === "Draft").length + openDrafts.length

    const items: Array<ResumeItem & { at: string }> = [
      ...matterRows.flatMap((m) => {
        if (m.origin_draft_id === null) return []
        const docs = list(m.matter_document as DocLite[] | DocLite | null)
        const live = docs.filter((d) => !d.is_deleted)
        const waiting = unchecked(docs)
        const ref = m.matter_number || m.matter_ref
        const name = m.client_name?.trim() || ref
        const note =
          m.status === "Failed"
            ? "Reading failed"
            : live.length === 0
              ? "Documents still to add"
              : waiting > 0
                ? waiting === 1
                  ? "1 detail to check"
                  : `${waiting} details to check`
                : "Documents are in, check the details"
        const href =
          m.status === "Failed"
            ? ROUTES.matters
            : live.length === 0
              ? documentsHref(m.origin_draft_id)
              : checkDetailsHref(m.origin_draft_id)
        return [{ name, note, href, at: m.updated_at ?? m.created_at }]
      }),
      ...openDrafts.map((d) => {
        const ref = d.matter_number || d.draft_ref
        const files = list(d.draft_file as { id: number }[] | { id: number } | null)
        return {
          name: ref,
          note: files.length === 0 ? "Documents still to add" : "Documents still to finish",
          href: documentsHref(d.id),
          at: d.saved_at,
        }
      }),
    ]

    items.sort((a, b) => (a.at < b.at ? 1 : -1))
    const body = {
      draftCount,
      items: items.slice(0, SHOWN).map(({ name, note, href }) => ({ name, note, href })),
    }
    const res = ok(body)
    res.headers.set("Cache-Control", "no-store")
    return res
  })
}
