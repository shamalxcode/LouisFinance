import type { NextRequest } from "next/server"

import { reextractDocument } from "@/lib/ai/reextract"
import { fail, guard, HttpError, maybe, must, ok, parseId } from "@/lib/api/http"
import { assertEditable, matterIdOfDocument } from "@/lib/db/documents"
import { remove } from "@/lib/storage"
import { db } from "@/lib/supabase/admin"

// Re-reading a document as another type takes a few seconds.
export const maxDuration = 120

/** Removes a document from its matter and deletes its own file from storage when it was split out of a bundle. */
export function DELETE(_request: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  return guard(async () => {
    const id = parseId((await ctx.params).id)
    if (id === null) return fail(400, "Invalid document id.")
    await assertEditable(await matterIdOfDocument(id))

    const row = maybe(
      await db()
        .from("matter_document")
        .select("document_path, original_document_path")
        .eq("id", id)
        .maybeSingle(),
    )
    must(await db().from("matter_document").update({ is_deleted: true }).eq("id", id).select("id"))

    // Only remove the split file. The original upload may still be shared by other documents.
    if (row?.document_path && row.document_path !== row.original_document_path) {
      await remove([row.document_path as string])
    }
    return ok({ id })
  })
}

/**
 * Corrects a document. Send `documentTypeId` to say what it really is (it is read again as that type),
 * and/or `slotId` to pin it to a checklist row (null un-pins it).
 */
export function PATCH(request: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  return guard(async () => {
    const id = parseId((await ctx.params).id)
    if (id === null) return fail(400, "Invalid document id.")

    let body: { documentTypeId?: number | null; slotId?: number | null }
    try {
      body = await request.json()
    } catch {
      return fail(400, "The request body must be JSON.")
    }

    const matterId = await matterIdOfDocument(id)
    await assertEditable(matterId)

    const current = maybe(await db().from("matter_document").select("document_type_id").eq("id", id).maybeSingle())
    let nextTypeId: number | null | undefined = undefined // undefined = leave as is

    if ("documentTypeId" in body) {
      const t = body.documentTypeId
      if (t !== null && !(typeof t === "number" && Number.isInteger(t) && t > 0)) return fail(400, "Unknown document type.")
      nextTypeId = t
    }

    if ("slotId" in body) {
      const slot = body.slotId
      if (slot !== null && slot !== undefined && !(typeof slot === "number" && Number.isInteger(slot) && slot > 0)) {
        return fail(400, "Unknown checklist item.")
      }
      if (slot) {
        // One document per row: free the row if another document held it.
        must(
          await db()
            .from("matter_document")
            .update({ synaps_doctype_id: null })
            .eq("matter_id", matterId)
            .eq("synaps_doctype_id", slot)
            .neq("id", id)
            .select("id"),
        )
        // If that row has its own AI document type, the document is that type.
        if (nextTypeId === undefined) {
          const mapped = maybe(await db().from("document_type").select("id").eq("synaps_doctype_id", slot).maybeSingle())
          if (mapped && mapped.id !== current?.document_type_id) nextTypeId = mapped.id as number
        }
      }
      const res = await db()
        .from("matter_document")
        .update({ synaps_doctype_id: slot ?? null })
        .eq("id", id)
        .select("id")
      if (res.error) {
        if (res.error.code === "23503") throw new HttpError(400, "That checklist item does not exist.")
        throw new Error(res.error.message)
      }
    }

    if (nextTypeId !== undefined && nextTypeId !== (current?.document_type_id ?? null)) {
      await reextractDocument(id, nextTypeId)
    }
    return ok({ id })
  })
}
