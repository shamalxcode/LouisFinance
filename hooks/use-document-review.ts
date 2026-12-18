"use client"

import { useCallback, useMemo, useState } from "react"

import { CONFIDENCE_THRESHOLD, isLowConfidence } from "@/lib/ai/confidence"
import { api } from "@/lib/api/client"
import type { DocumentField, MatterDocumentView } from "@/lib/types"

/** A field needs a person's eye when it is unconfirmed and either empty or low-confidence (< 85, PWA). */
export function fieldNeedsCheck(f: DocumentField) {
  if (f.confirmed) return false
  if (!f.value?.trim()) return true
  return isLowConfidence(f.confidence)
}

export { CONFIDENCE_THRESHOLD }

/**
 * Local editing state for the Check the details screen. Confirmations are saved to the server as
 * they happen; `onSaved` reloads the documents so the rest of the page stays in step.
 */
export function useDocumentReview(documents: MatterDocumentView[], onSaved: () => void) {
  const [docId, setDocId] = useState<number | null>(null)
  const [fieldId, setFieldId] = useState<number | null>(null)
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const active = useMemo(() => {
    if (!documents.length) return null
    return documents.find((d) => d.id === docId) ?? documents[0]
  }, [documents, docId])

  const openField = active?.fields.find((f) => f.id === fieldId) ?? null

  const selectDocument = useCallback((id: number) => {
    setDocId(id)
    setFieldId(null)
    setDraft("")
    setProblem(null)
  }, [])

  const selectField = useCallback((f: DocumentField) => {
    setFieldId(f.id)
    setDraft(f.value ?? "")
    setProblem(null)
  }, [])

  /** Opens a document and a field in one step (used by the "needs your eye" list). */
  const selectDocumentField = useCallback((documentId: number, field: DocumentField) => {
    setDocId(documentId)
    setFieldId(field.id)
    setDraft(field.value ?? "")
    setProblem(null)
  }, [])

  const closeField = useCallback(() => {
    setFieldId(null)
  }, [])

  const saveField = useCallback(async () => {
    if (!active || !openField) return
    setBusy(true)
    setProblem(null)
    try {
      await api(`/api/documents/${active.id}/fields/${openField.id}`, { method: "PATCH", body: { value: draft } })
      const next = active.fields.find((f) => f.id !== openField.id && fieldNeedsCheck(f))
      if (next) {
        setFieldId(next.id)
        setDraft(next.value ?? "")
      } else {
        setFieldId(null)
      }
      onSaved()
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }, [active, openField, draft, onSaved])

  const confirmDocument = useCallback(async () => {
    if (!active) return
    setBusy(true)
    setProblem(null)
    try {
      await api(`/api/documents/${active.id}/confirm`, { method: "POST" })
      setFieldId(null)
      onSaved()
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }, [active, onSaved])

  const removeDocument = useCallback(async () => {
    if (!active) return
    if (!window.confirm(`Remove "${active.name}" from this matter?`)) return
    setBusy(true)
    setProblem(null)
    try {
      await api(`/api/documents/${active.id}`, { method: "DELETE" })
      setDocId(null)
      setFieldId(null)
      onSaved()
    } catch (e) {
      setProblem((e as Error).message)
    } finally {
      setBusy(false)
    }
  }, [active, onSaved])

  const reassign = useCallback(
    async (patch: { documentTypeId?: number | null; slotId?: number | null }) => {
      if (!active) return
      setBusy(true)
      setProblem(null)
      try {
        await api(`/api/documents/${active.id}`, { method: "PATCH", body: patch })
        setFieldId(null)
        onSaved()
      } catch (e) {
        setProblem((e as Error).message)
      } finally {
        setBusy(false)
      }
    },
    [active, onSaved],
  )

  const pending = useMemo(
    () =>
      documents.flatMap((d) =>
        d.fields.filter(fieldNeedsCheck).map((f) => ({
          documentId: d.id,
          documentName: d.typeName ?? d.name,
          field: f,
        })),
      ),
    [documents],
  )
  const remaining = pending.length
  const unconfirmedDocs = documents.filter((d) => !d.confirmed).length

  return {
    active,
    openField,
    draft,
    setDraft,
    busy,
    problem,
    pending,
    remaining,
    unconfirmedDocs,
    selectDocument,
    selectField,
    selectDocumentField,
    closeField,
    saveField,
    confirmDocument,
    removeDocument,
    reassign,
  }
}
