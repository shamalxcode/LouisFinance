import "server-only"

import { randomUUID } from "node:crypto"

import { detectBundles } from "@/lib/ai/bundle-detector"
import { classifyPages } from "@/lib/ai/classify-pages"
import { documentConfidencePct, statusFromConfidence } from "@/lib/ai/confidence"
import { extractFields } from "@/lib/ai/extract-fields"
import { cleanupScope, newScope } from "@/lib/ai/gemini"
import { countPages, extractPages } from "@/lib/ai/pdf"
import { loadDocTypes, OTHER, type DocType } from "@/lib/ai/vocabulary"
import { must, one } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import { download, mimeFor, safeName, upload } from "@/lib/storage"

const ID_DOCUMENT = "ID Document"

/** Updates the job row the browser is polling. `stage` is the plain-English line shown to the user. */
async function setJob(jobId: string, patch: { status?: string; progress?: number; stage?: string; error?: string; documents?: number[] }) {
  const { data } = await db().from("ai_job").select("result").eq("id", jobId).single()
  const result = { ...((data?.result as Record<string, unknown> | null) ?? {}) }
  if (patch.stage !== undefined) result.stage = patch.stage
  if (patch.documents !== undefined) result.documents = patch.documents
  await db()
    .from("ai_job")
    .update({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.progress !== undefined ? { progress: patch.progress } : {}),
      ...(patch.error !== undefined ? { error: patch.error } : {}),
      result,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId)
}

/** Runs `worker` over `items` with at most `limit` in flight at once. */
async function pool<T>(items: T[], limit: number, worker: (item: T, index: number) => Promise<void>) {
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++
        await worker(items[i], i)
      }
    }),
  )
}

/**
 * Reads one uploaded file end to end: classify pages, group them into documents, split the file
 * when it was a bundle, read the fields of each document and save everything on the matter.
 * Nothing is saved until every document has been read, so a failure leaves no half-finished rows.
 */
export async function processDraftFile(
  jobId: string,
  matterId: number,
  draftFileId: number,
  slotId: number | null = null,
  uploadMs: number | null = null,
  replaceDocumentId: number | null = null,
) {
  const started = Date.now()
  const scope = newScope()
  try {
    await setJob(jobId, { status: "running", progress: 3, stage: "Opening the file" })

    const file = one(
      await db().from("draft_file").select("id, file_name, file_size, storage_path").eq("id", draftFileId).single(),
    )
    if (!file.storage_path) throw new Error("The file never finished uploading.")

    const mime = mimeFor(file.file_name)
    const bytes = await download(file.storage_path)
    const isPdf = mime === "application/pdf"
    const pageCount = isPdf ? await countPages(bytes) : 1
    const types = await loadDocTypes()
    const byName = new Map(types.map((t) => [t.name, t]))

    // Stage 1: what is each page?
    await setJob(jobId, { progress: 8, stage: pageCount > 1 ? `Working out what each of the ${pageCount} pages is` : "Working out what this is" })
    const classified = await classifyPages(bytes, mime, pageCount, types, scope, (done) =>
      setJob(jobId, { progress: 8 + Math.round((done / pageCount) * 32) }),
    )

    // Stage 2: which pages belong together?
    const groups = detectBundles(classified.pages)
    const wholeFile = groups.length === 1 && groups[0].pages.length === pageCount
    await setJob(jobId, {
      progress: 42,
      stage: groups.length > 1 ? `Found ${groups.length} documents in this file` : "Reading the document",
    })

    // Stage 3: read each document (3 at a time).
    const base = file.file_name.replace(/\.[^.]+$/, "")
    const stamp = randomUUID().slice(0, 8)
    const prepared: {
      type: DocType | undefined
      typeName: string
      pages: number[]
      confidence: number
      name: string
      path: string
      size: number
      extraction: Awaited<ReturnType<typeof extractFields>>
    }[] = []

    await pool(groups, 3, async (g, i) => {
      const type = byName.get(g.type)
      let docBytes: Uint8Array = bytes
      let path = file.storage_path as string
      let name = file.file_name

      if (!wholeFile && isPdf) {
        docBytes = await extractPages(bytes, g.pages)
        const range = g.pages.length === 1 ? `p${g.pages[0]}` : `p${g.pages[0]}-${g.pages[g.pages.length - 1]}`
        name = `${base} - ${g.type} (${range}).pdf`
        path = `matters/${matterId}/${stamp}-${i + 1}-${safeName(name)}`
        await upload(path, docBytes, "application/pdf")
      }

      const extraction = await extractFields(docBytes, mime, type, scope)
      prepared[i] = {
        type,
        typeName: g.type,
        pages: g.pages,
        confidence: g.confidence,
        name,
        path,
        size: docBytes.byteLength,
        extraction,
      }
      const done = prepared.filter(Boolean).length
      await setJob(jobId, { progress: 42 + Math.round((done / groups.length) * 50), stage: `Read ${done} of ${groups.length}` })
    })

    // Save: documents, then their fields.
    await setJob(jobId, { progress: 94, stage: "Saving" })
    const classifyShare = Math.ceil((classified.usage.inputTokens + classified.usage.outputTokens) / groups.length)
    const elapsed = Date.now() - started
    const documentIds: number[] = []
    let clientName: string | null = null
    let clientId: string | null = null

    for (const d of prepared) {
      const isOther = d.typeName === OTHER || !d.type
      // PWA: prefer average of field confidences when fields exist; else page-group average.
      const confidencePct = documentConfidencePct(
        d.extraction.fields.map((f) => f.confidence),
        d.confidence,
      )
      const row = one(
        await db()
          .from("matter_document")
          .insert({
            matter_id: matterId,
            document_type_id: isOther ? null : d.type!.id,
            // Added with "Browse" on one checklist row and it held one document: that row is where it belongs.
            synaps_doctype_id: groups.length === 1 ? slotId : null,
            file_name: d.name,
            document_path: d.path,
            original_document_path: wholeFile ? null : file.storage_path,
            pages: d.pages.length,
            page_numbers: d.pages,
            confidence: confidencePct,
            status: statusFromConfidence(confidencePct, isOther),
            file_size_bytes: d.size,
            prompt_tokens: d.extraction.usage.inputTokens,
            completion_tokens: d.extraction.usage.outputTokens,
            ai_tokens_used: d.extraction.usage.inputTokens + d.extraction.usage.outputTokens + classifyShare,
            processing_duration_ms: elapsed,
            upload_duration_ms: uploadMs,
          })
          .select("id")
          .single(),
      )
      documentIds.push(row.id as number)

      if (d.extraction.fields.length) {
        must(
          await db()
            .from("matter_document_field")
            .insert(
              d.extraction.fields.map((f) => ({
                matter_document_id: row.id,
                label: f.label,
                ai_value: f.value,
                value: f.value,
                confidence: f.confidence,
                page_number: f.page,
              })),
            ),
        )
      }

      // The ID Document decides who the client is. No other document may rename them.
      if (d.typeName === ID_DOCUMENT && d.extraction.personName && !clientName) {
        clientName = d.extraction.personName
        clientId = d.extraction.idNumber
      }
    }

    if (clientName) {
      const current = one(await db().from("matter").select("client_name").eq("id", matterId).single())
      if (!current.client_name) {
        must(await db().from("matter").update({ client_name: clientName, client_id_number: clientId }).eq("id", matterId).select("id"))
      }
    }
    must(await db().from("matter").update({ updated_at: new Date().toISOString() }).eq("id", matterId).select("id"))

    // The new file has been saved, so the one it replaces leaves the list.
    if (replaceDocumentId != null) {
      const gone = await db()
        .from("matter_document")
        .update({ is_deleted: true })
        .eq("id", replaceDocumentId)
        .eq("matter_id", matterId)
        .eq("is_deleted", false)
        .select("id")
      if (gone.error) console.error("[ai] could not replace the previous document", gone.error.message)
    }

    await setJob(jobId, {
      status: "done",
      progress: 100,
      stage: groups.length > 1 ? `Found and read ${groups.length} documents` : "Document read",
      documents: documentIds,
    })
  } catch (e) {
    console.error("[ai] processing failed", e)
    await db()
      .from("matter")
      .update({ status: "Failed", updated_at: new Date().toISOString() })
      .eq("id", matterId)
      .in("status", ["Draft", "Failed"])
    await setJob(jobId, {
      status: "failed",
      stage: "Could not read this file",
      error: e instanceof Error ? e.message.slice(0, 400) : "Unknown error",
    })
  } finally {
    await cleanupScope(scope)
  }
}
