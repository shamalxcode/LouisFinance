import type { NextRequest } from "next/server"

import { fail, guard, must, ok, parseId } from "@/lib/api/http"
import { assertEditable, matterIdOfDocument } from "@/lib/db/documents"
import { db } from "@/lib/supabase/admin"

/** "Everything on this document is right": confirms every value as it now stands. */
export function POST(_request: NextRequest, ctx: RouteContext<"/api/documents/[id]/confirm">) {
  return guard(async () => {
    const id = parseId((await ctx.params).id)
    if (id === null) return fail(400, "Invalid document id.")
    await assertEditable(await matterIdOfDocument(id))

    must(await db().from("matter_document_field").update({ confirmed: true }).eq("matter_document_id", id).select("id"))
    must(
      await db()
        .from("matter_document")
        .update({ confirmed: true, status: "Confirmed", confirmed_at: new Date().toISOString() })
        .eq("id", id)
        .select("id"),
    )
    return ok({ id })
  })
}
