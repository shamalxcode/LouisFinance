import type { NextRequest } from "next/server"

import { fail, guard, must, ok } from "@/lib/api/http"
import { DRAFT_COLUMNS, isMatterNumberTaken, loadDraft, toDraft } from "@/lib/db/drafts"
import { db } from "@/lib/supabase/admin"
import { CLAIMANT_CATEGORIES, type ClaimantCategory, type DraftInput } from "@/lib/types"

/** Saved drafts, newest first. */
export function GET() {
  return guard(async () => {
    const rows = must(
      await db().from("draft").select(DRAFT_COLUMNS).eq("is_archived", false).order("saved_at", { ascending: false }),
    )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return ok((rows ?? []).map((r) => toDraft(r as any)))
  })
}

// Lookup ids are smallint columns, so anything above 32767 can't exist.
const idOrNull = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v > 0 && v <= 32767 ? v : null)

/** Create a draft, or update it when `id` is sent. Used by "Save draft" and "Add documents". */
export function POST(request: NextRequest) {
  return guard(async () => {
    let body: DraftInput
    try {
      body = await request.json()
    } catch {
      return fail(400, "The request body must be JSON.")
    }

    const category = (body.claimantCategory ?? "Adult") as ClaimantCategory
    if (!CLAIMANT_CATEGORIES.includes(category)) return fail(400, "Unknown claimant category.")

    const matterNumber = typeof body.matterNumber === "string" ? body.matterNumber.trim().slice(0, 100) : ""
    const id = idOrNull(body.id)

    if (matterNumber && (await isMatterNumberTaken(matterNumber, id))) {
      return fail(409, `Matter number "${matterNumber}" is already in use by another matter.`)
    }

    const values = {
      matter_number: matterNumber || null,
      matter_type_id: idOrNull(body.matterTypeId),
      legal_status_id: idOrNull(body.legalStatusId),
      product_id: idOrNull(body.productId),
      claimant_category: category,
      is_minor_or_deceased: category !== "Adult",
      stage: typeof body.stage === "string" ? body.stage.slice(0, 40) : null,
      saved_at: new Date().toISOString(),
    }

    const res =
      id === null
        ? await db().from("draft").insert(values).select("id").single()
        : await db().from("draft").update(values).eq("id", id).select("id").maybeSingle()

    if (res.error) {
      // 23503 = a referenced matter type / legal status / product does not exist.
      if (res.error.code === "23503") return fail(400, "One of the selected options no longer exists. Refresh the page.")
      throw new Error(res.error.message)
    }
    if (!res.data) return fail(404, "Draft not found.")

    return ok(await loadDraft(res.data.id), id === null ? 201 : 200)
  })
}
