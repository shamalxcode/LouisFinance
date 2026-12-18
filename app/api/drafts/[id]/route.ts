import type { NextRequest } from "next/server"

import { fail, guard, must, ok, parseId } from "@/lib/api/http"
import { loadDraft } from "@/lib/db/drafts"
import { matterIdForDraft } from "@/lib/db/documents"
import { db } from "@/lib/supabase/admin"
import { remove } from "@/lib/storage"

export function GET(_request: NextRequest, ctx: RouteContext<"/api/drafts/[id]">) {
  return guard(async () => {
    const id = parseId((await ctx.params).id)
    if (id === null) return fail(400, "Invalid draft id.")
    const draft = await loadDraft(id)
    return draft ? ok(draft) : fail(404, "Draft not found.")
  })
}

/** Deletes a draft that has not become a matter yet, together with any files already sent for it. */
export function DELETE(_request: NextRequest, ctx: RouteContext<"/api/drafts/[id]">) {
  return guard(async () => {
    const id = parseId((await ctx.params).id)
    if (id === null) return fail(400, "Invalid draft id.")

    // Once documents were read, the draft is the matter's record. It stays.
    if ((await matterIdForDraft(id)) !== null) {
      return fail(409, "Documents were already added to this matter, so it can no longer be deleted.")
    }

    const files = must(await db().from("draft_file").select("storage_path").eq("draft_id", id)) ?? []
    await remove(files.map((f) => f.storage_path as string | null).filter((p): p is string => !!p))
    must(await db().from("draft").delete().eq("id", id).select("id"))
    return ok({ id })
  })
}
