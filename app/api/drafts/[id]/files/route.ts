import type { NextRequest } from "next/server"

import { fail, guard, maybe, must, ok, one, parseId } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import { createUploadTarget, mimeFor, READABLE_MIME, safeName } from "@/lib/storage"
import { MAX_FILES_PER_UPLOAD, MAX_UPLOAD_BYTES, type UploadRequestFile, type UploadTarget } from "@/lib/types"

const mb = (bytes: number) => Math.round(bytes / 1024 / 1024)

/**
 * Step 1 of an upload: say which files are coming and get a one-time link for each.
 * The browser then sends the file bytes straight to storage, so large files never pass through here.
 */
export function POST(request: NextRequest, ctx: RouteContext<"/api/drafts/[id]/files">) {
  return guard(async () => {
    const draftId = parseId((await ctx.params).id)
    if (draftId === null) return fail(400, "Invalid draft id.")

    let body: { files?: UploadRequestFile[] }
    try {
      body = await request.json()
    } catch {
      return fail(400, "The request body must be JSON.")
    }
    const files = Array.isArray(body.files) ? body.files : []
    if (!files.length) return fail(400, "No files were sent.")
    if (files.length > MAX_FILES_PER_UPLOAD) return fail(400, `Add up to ${MAX_FILES_PER_UPLOAD} files at a time.`)

    for (const f of files) {
      if (typeof f?.name !== "string" || !f.name.trim()) return fail(400, "A file has no name.")
      if (!READABLE_MIME.has(mimeFor(f.name, f.type))) {
        return fail(400, `"${f.name}" cannot be read. Add a PDF, or a JPG, PNG, WEBP or HEIC photo.`)
      }
      if (typeof f.size !== "number" || f.size <= 0) return fail(400, `"${f.name}" is empty.`)
      if (f.size > MAX_UPLOAD_BYTES) {
        return fail(400, `"${f.name}" is ${mb(f.size)} MB. Each file can be up to ${mb(MAX_UPLOAD_BYTES)} MB.`)
      }
    }

    const draft = maybe(await db().from("draft").select("id").eq("id", draftId).maybeSingle())
    if (!draft) return fail(404, "Draft not found.")

    const targets: UploadTarget[] = []
    for (const f of files) {
      const row = one(
        await db().from("draft_file").insert({ draft_id: draftId, file_name: f.name.trim(), file_size: f.size }).select("id").single(),
      )
      const path = `drafts/${draftId}/${row.id}-${safeName(f.name)}`
      const target = await createUploadTarget(path)
      must(await db().from("draft_file").update({ storage_path: target.path }).eq("id", row.id).select("id"))
      targets.push({ fileId: row.id as number, fileName: f.name.trim(), path: target.path, token: target.token })
    }

    return ok(targets, 201)
  })
}
