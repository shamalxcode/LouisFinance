import type { NextRequest } from "next/server"

import { fail, guard, ok, parseId } from "@/lib/api/http"
import { loadMatterDocuments, matterIdForDraft, matterStatus } from "@/lib/db/documents"
import type { DraftDocuments } from "@/lib/types"

/** The documents already read for a draft's matter (empty until the first file has been read). */
export function GET(_request: NextRequest, ctx: RouteContext<"/api/drafts/[id]/documents">) {
  return guard(async () => {
    const draftId = parseId((await ctx.params).id)
    if (draftId === null) return fail(400, "Invalid draft id.")

    const matterId = await matterIdForDraft(draftId)
    const result: DraftDocuments =
      matterId === null
        ? { matterId: null, status: null, documents: [] }
        : { matterId, status: await matterStatus(matterId), documents: await loadMatterDocuments(matterId) }
    return ok(result)
  })
}
