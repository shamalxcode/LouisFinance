import type { NextRequest } from "next/server"

import { fail, guard, maybe, must, ok, parseId } from "@/lib/api/http"
import { buildChecklist } from "@/lib/checklist"
import { loadMatterDocuments, matterStatus } from "@/lib/db/documents"
import { loadRequirements } from "@/lib/db/requirements"
import { db } from "@/lib/supabase/admin"
import type { MatterStatusName } from "@/lib/types"

/**
 * Submits a Draft (or a Failed matter being tried again).
 * Sets status to Submitted when every required document is in and confirmed.
 * If the update itself fails, the matter is marked Failed.
 */
export function POST(request: NextRequest, ctx: RouteContext<"/api/matters/[id]/submit">) {
  return guard(async () => {
    const matterId = parseId((await ctx.params).id)
    if (matterId === null) return fail(400, "Invalid matter id.")

    let body: { action?: string }
    try {
      body = await request.json()
    } catch {
      return fail(400, "The request body must be JSON.")
    }

    const status = await matterStatus(matterId)

    if (body.action !== "submit") return fail(400, 'Send action "submit".')
    if (status === "Submitted") return fail(409, "This matter has already been submitted.")
    if (status !== "Draft" && status !== "Failed") return fail(409, "Only a draft can be submitted.")

    const matter = maybe(
      await db().from("matter").select("legal_status_id, matter_type_id").eq("id", matterId).maybeSingle(),
    )
    if (!matter?.legal_status_id) return fail(400, "Choose the legal status before sending this matter for review.")

    const required = await loadRequirements(matter.legal_status_id as number, (matter.matter_type_id as number | null) ?? null)
    const checklist = buildChecklist(required, await loadMatterDocuments(matterId, false))

    if (!checklist.complete) {
      const missing = checklist.rows.filter((r) => r.group === "always" && r.state === "none").length
      return fail(
        409,
        missing > 0
          ? `${missing === 1 ? "1 required document is" : `${missing} required documents are`} still missing.`
          : "One of the \"any one of these\" documents is still missing.",
      )
    }
    if (!checklist.reviewed) return fail(409, "Check and confirm the details of every document first.")

    const now = new Date().toISOString()
    try {
      must(
        await db().from("matter").update({ status: "Submitted", submitted_at: now, updated_at: now }).eq("id", matterId).select("id"),
      )
    } catch (e) {
      await db().from("matter").update({ status: "Failed", updated_at: now }).eq("id", matterId)
      throw e
    }
    return ok({ status: "Submitted" as MatterStatusName })
  })
}
