import type { NextRequest } from "next/server"

import { fail, guard, maybe, must, ok, parseId } from "@/lib/api/http"
import { assertEditable, matterIdOfDocument } from "@/lib/db/documents"
import { db } from "@/lib/supabase/admin"

/**
 * Confirms one value the AI read, or corrects it. `value` is the text the person settled on and the
 * value is marked confirmed. When every value of a document is confirmed, the document is too.
 */
export function PATCH(request: NextRequest, ctx: RouteContext<"/api/documents/[id]/fields/[fieldId]">) {
  return guard(async () => {
    const params = await ctx.params
    const documentId = parseId(params.id)
    const fieldId = parseId(params.fieldId)
    if (documentId === null || fieldId === null) return fail(400, "Invalid id.")

    let body: { value?: string | null }
    try {
      body = await request.json()
    } catch {
      return fail(400, "The request body must be JSON.")
    }
    if (body.value !== null && typeof body.value !== "string") return fail(400, "Send the value as text.")
    const value = body.value === null ? null : body.value.trim().slice(0, 2000) || null

    await assertEditable(await matterIdOfDocument(documentId))

    const field = maybe(
      await db().from("matter_document_field").select("id").eq("id", fieldId).eq("matter_document_id", documentId).maybeSingle(),
    )
    if (!field) return fail(404, "Value not found.")

    must(await db().from("matter_document_field").update({ value, confirmed: true }).eq("id", fieldId).select("id"))

    // Document is confirmed once nothing is left unconfirmed.
    const open = await db()
      .from("matter_document_field")
      .select("id", { count: "exact", head: true })
      .eq("matter_document_id", documentId)
      .eq("confirmed", false)
    if (open.error) throw new Error(open.error.message)
    const allDone = (open.count ?? 0) === 0
    must(
      await db()
        .from("matter_document")
        .update({ confirmed: allDone, status: allDone ? "Confirmed" : "Needs review", confirmed_at: allDone ? new Date().toISOString() : null })
        .eq("id", documentId)
        .select("id"),
    )

    return ok({ id: fieldId, documentConfirmed: allDone })
  })
}
