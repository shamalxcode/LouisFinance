import { after, type NextRequest } from "next/server"

import { processDraftFile } from "@/lib/ai/process-upload"
import { fail, guard, maybe, must, ok, one, parseId } from "@/lib/api/http"
import { ensureMatterForDraft } from "@/lib/db/documents"
import { db } from "@/lib/supabase/admin"

// The AI can take a while on a long bundle; allow the background work to run that long.
export const maxDuration = 300

/**
 * Step 2 of an upload: the file has reached storage, so make the matter (first time only) and start
 * the AI. Returns straight away with a job id; the browser polls /api/jobs/[id] for progress.
 */
export function POST(request: NextRequest, ctx: RouteContext<"/api/drafts/[id]/process">) {
  return guard(async () => {
    const draftId = parseId((await ctx.params).id)
    if (draftId === null) return fail(400, "Invalid draft id.")

    let body: { fileId?: number; slotId?: number | null; uploadMs?: number | null; replaceDocumentId?: number | null }
    try {
      body = await request.json()
    } catch {
      return fail(400, "The request body must be JSON.")
    }
    const fileId = body.fileId
    if (typeof fileId !== "number" || !Number.isInteger(fileId)) return fail(400, "Say which file to read.")
    // Set when the file was added with "Browse" on one checklist row: the document it holds belongs to that row.
    const slotId = typeof body.slotId === "number" && Number.isInteger(body.slotId) && body.slotId > 0 ? body.slotId : null
    const uploadMs =
      typeof body.uploadMs === "number" && Number.isFinite(body.uploadMs) && body.uploadMs >= 0 && body.uploadMs <= 30 * 60 * 1000
        ? Math.round(body.uploadMs)
        : null
    const replaceDocumentId =
      typeof body.replaceDocumentId === "number" && Number.isInteger(body.replaceDocumentId) && body.replaceDocumentId > 0
        ? body.replaceDocumentId
        : null

    const file = maybe(
      await db().from("draft_file").select("id, storage_path").eq("id", fileId).eq("draft_id", draftId).maybeSingle(),
    )
    if (!file || !file.storage_path) return fail(404, "File not found.")

    // Already being read, or already read? Hand back the same job instead of reading it twice.
    const existing = must(
      await db()
        .from("ai_job")
        .select("id, status")
        .eq("result->>fileId", String(fileId))
        .in("status", ["queued", "running", "done"])
        .order("created_at", { ascending: false })
        .limit(1),
    )
    if (existing?.length) return ok({ jobId: existing[0].id as string })

    const matterId = await ensureMatterForDraft(draftId)
    must(await db().from("draft_file").update({ is_uploaded: true }).eq("id", fileId).select("id"))

    const job = one(
      await db()
        .from("ai_job")
        .insert({
          kind: "classify-pages",
          matter_id: matterId,
          status: "queued",
          result: { fileId, slotId, uploadMs, replaceDocumentId, stage: "Waiting to start" },
        })
        .select("id")
        .single(),
    )
    const jobId = job.id as string

    after(() => processDraftFile(jobId, matterId, fileId, slotId, uploadMs, replaceDocumentId))
    return ok({ jobId, matterId }, 202)
  })
}
