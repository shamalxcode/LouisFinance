"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { api } from "@/lib/api/client"
import { browserSupabase, UPLOAD_BUCKET } from "@/lib/supabase/browser"
import { MAX_FILES_PER_UPLOAD, MAX_UPLOAD_BYTES, type ReadJob, type UploadTarget } from "@/lib/types"

export type UploadPhase = "uploading" | "reading" | "done" | "failed"

/** One file the user added, from the moment it is chosen until it has been read. */
export interface UploadItem {
  key: string
  name: string
  phase: UploadPhase
  /** 0 to 100 across upload and reading. */
  progress: number
  /** Plain-English line, e.g. "Working out what each of the 5 pages is". */
  stage: string
  error?: string
  /** Set once the file is in storage, so a failed read can be retried without uploading again. */
  fileId?: number
  /** The checklist row this file was added for with "Browse", if any. */
  slotId?: number
  /** The document this file replaces, when Browse was used on a row that already had one. */
  replaceDocumentId?: number
  /** Milliseconds the file took to reach storage. Kept so a retry can still record it. */
  uploadMs?: number
}

const READABLE_EXT = new Set(["pdf", "jpg", "jpeg", "png", "webp", "heic", "heif"])
export const ACCEPTED_FILES = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.heif"

const POLL_MS = 1500
const PARALLEL = 3
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const mb = (bytes: number) => Math.round(bytes / 1024 / 1024)

let counter = 0
const nextKey = () => `f${Date.now().toString(36)}-${counter++}`

/** Why we would refuse this file before sending it, or null when it is fine. */
function refuse(file: File): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  if (!READABLE_EXT.has(ext)) return "Add a PDF, or a JPG, PNG, WEBP or HEIC photo."
  if (file.size === 0) return "This file is empty."
  if (file.size > MAX_UPLOAD_BYTES) return `This file is ${mb(file.size)} MB. For now each file can be up to ${mb(MAX_UPLOAD_BYTES)} MB.`
  return null
}

/**
 * Sends files to storage, asks the server to read them, and follows each read to the end.
 * `onRead` runs whenever a file finished, so the screen can reload the matter's documents.
 */
export function useMatterUpload(draftId: number, onRead: () => void) {
  const [items, setItems] = useState<UploadItem[]>([])
  const alive = useRef(true)
  const onReadRef = useRef(onRead)

  useEffect(() => {
    onReadRef.current = onRead
  }, [onRead])
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const patch = useCallback((key: string, p: Partial<UploadItem>) => {
    if (!alive.current) return
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)))
  }, [])

  /** Starts reading an uploaded file and follows the job until it is done or has failed. */
  const read = useCallback(
    async (key: string, fileId: number, slotId?: number, uploadMs?: number, replaceDocumentId?: number) => {
      patch(key, { phase: "reading", progress: 10, stage: "Waiting to start", error: undefined, fileId, replaceDocumentId })
      try {
        const { jobId } = await api<{ jobId: string }>(`/api/drafts/${draftId}/process`, {
          method: "POST",
          body: { fileId, slotId, uploadMs, replaceDocumentId },
        })
        let misses = 0
        while (alive.current) {
          let job: ReadJob
          try {
            job = await api<ReadJob>(`/api/jobs/${jobId}`)
            misses = 0
          } catch (e) {
            if (++misses >= 5) throw e
            await sleep(POLL_MS)
            continue
          }
          if (job.status === "failed") {
            patch(key, { phase: "failed", stage: "Could not read this file", error: job.error ?? "We could not read this file." })
            return
          }
          if (job.status === "done") {
            patch(key, { phase: "done", progress: 100, stage: job.stage })
            onReadRef.current()
            return
          }
          patch(key, { progress: 10 + Math.round(job.progress * 0.9), stage: job.stage || "Reading" })
          await sleep(POLL_MS)
        }
      } catch (e) {
        patch(key, { phase: "failed", stage: "Could not read this file", error: (e as Error).message })
      }
    },
    [draftId, patch],
  )

  const addFiles = useCallback(
    async (chosen: File[], slotId?: number, replaceDocumentId?: number) => {
      if (!chosen.length) return
      const batch = chosen.slice(0, MAX_FILES_PER_UPLOAD)
      const entries = batch.map((file) => ({ file, key: nextKey(), problem: refuse(file) }))

      setItems((list) => [
        ...list,
        ...entries.map(
          (e): UploadItem =>
            e.problem
              ? { key: e.key, name: e.file.name, phase: "failed", progress: 0, stage: "Not added", error: e.problem }
              : { key: e.key, name: e.file.name, phase: "uploading", progress: 3, stage: "Uploading", slotId, replaceDocumentId },
        ),
        ...(chosen.length > batch.length
          ? [
              {
                key: nextKey(),
                name: `${chosen.length - batch.length} more files`,
                phase: "failed" as const,
                progress: 0,
                stage: "Not added",
                error: `Add up to ${MAX_FILES_PER_UPLOAD} files at a time.`,
              },
            ]
          : []),
      ])

      const good = entries.filter((e) => !e.problem)
      if (!good.length) return

      let targets: UploadTarget[]
      try {
        targets = await api<UploadTarget[]>(`/api/drafts/${draftId}/files`, {
          method: "POST",
          body: { files: good.map((e) => ({ name: e.file.name, size: e.file.size, type: e.file.type })) },
        })
      } catch (e) {
        good.forEach((g) => patch(g.key, { phase: "failed", stage: "Not added", error: (e as Error).message }))
        return
      }

      let next = 0
      await Promise.all(
        Array.from({ length: Math.min(PARALLEL, good.length) }, async () => {
          while (next < good.length) {
            const i = next++
            const { file, key } = good[i]
            const target = targets[i]
            try {
              const started = performance.now()
              const { error } = await browserSupabase()
                .storage.from(UPLOAD_BUCKET)
                .uploadToSignedUrl(target.path, target.token, file, { contentType: file.type || undefined })
              if (error) throw new Error("The upload did not go through. Please try again.")
              const uploadMs = Math.max(0, Math.round(performance.now() - started))
              patch(key, { fileId: target.fileId, progress: 10, uploadMs })
              await read(key, target.fileId, slotId, uploadMs, replaceDocumentId)
            } catch (e) {
              patch(key, { phase: "failed", stage: "Not added", error: (e as Error).message })
            }
          }
        }),
      )
    },
    [draftId, patch, read],
  )

  const retry = useCallback(
    (key: string) => {
      const item = items.find((i) => i.key === key)
      if (item?.fileId !== undefined) void read(key, item.fileId, item.slotId, item.uploadMs, item.replaceDocumentId)
    },
    [items, read],
  )

  const dismiss = useCallback((key: string) => setItems((list) => list.filter((i) => i.key !== key)), [])

  return { items, addFiles, retry, dismiss, busy: items.some((i) => i.phase === "uploading" || i.phase === "reading") }
}
