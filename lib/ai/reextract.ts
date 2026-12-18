import "server-only"

import { CONFIDENCE_THRESHOLD, documentConfidencePct, statusFromConfidence } from "@/lib/ai/confidence"
import { extractFields } from "@/lib/ai/extract-fields"
import { cleanupScope, newScope } from "@/lib/ai/gemini"
import { loadDocTypes } from "@/lib/ai/vocabulary"
import { HttpError, maybe, must } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import { download, mimeFor } from "@/lib/storage"

/**
 * Re-reads one document as a different document type (the AI guessed wrong, or a person is pinning it
 * to a checklist slot). The old values are replaced and the document goes back to "not yet confirmed".
 * Pass `null` to file it as an unrecognised ("Other") document.
 */
export async function reextractDocument(documentId: number, documentTypeId: number | null) {
  const doc = maybe(
    await db().from("matter_document").select("id, file_name, document_path").eq("id", documentId).maybeSingle(),
  )
  if (!doc?.document_path) throw new HttpError(404, "This document's file is missing.")

  const types = await loadDocTypes()
  const type = documentTypeId === null ? undefined : types.find((t) => t.id === documentTypeId)
  if (documentTypeId !== null && !type) throw new HttpError(400, "That document type does not exist.")

  const scope = newScope()
  try {
    const bytes = await download(doc.document_path as string)
    const extraction = await extractFields(bytes, mimeFor(doc.file_name as string), type, scope)

    must(await db().from("matter_document_field").delete().eq("matter_document_id", documentId).select("id"))
    if (extraction.fields.length) {
      must(
        await db()
          .from("matter_document_field")
          .insert(
            extraction.fields.map((f) => ({
              matter_document_id: documentId,
              label: f.label,
              ai_value: f.value,
              value: f.value,
              confidence: f.confidence,
              page_number: f.page,
            })),
          ),
      )
    }

    const fieldPcts = extraction.fields.map((f) => f.confidence)
    const isOther = !type
    // No page-group score on re-extract; with fields use their average, else pass the type bar.
    const confidencePct = documentConfidencePct(fieldPcts, isOther ? 0 : CONFIDENCE_THRESHOLD)
    must(
      await db()
        .from("matter_document")
        .update({
          document_type_id: documentTypeId,
          confidence: confidencePct,
          status: statusFromConfidence(confidencePct, isOther),
          confirmed: false,
          confirmed_at: null,
          prompt_tokens: extraction.usage.inputTokens,
          completion_tokens: extraction.usage.outputTokens,
        })
        .eq("id", documentId)
        .select("id"),
    )
  } finally {
    await cleanupScope(scope)
  }
}
