"use client"

import { useState } from "react"

import { Icon } from "@/components/ui/icon"
import { Skeleton } from "@/components/ui/skeleton"
import type { MatterDocumentView } from "@/lib/types"

interface DocumentViewerProps {
  document: MatterDocumentView | null
  /** Jump the PDF to this 1-based page when a field is opened. */
  focusPage?: number | null
}

/** Browser PDF viewer. Page jump via hash; side panes off. */
function pdfEmbedUrl(url: string, page?: number | null) {
  const base = url.split("#")[0]
  const pageBit = page && page > 0 ? `page=${page}&` : ""
  return `${base}#${pageBit}toolbar=1&navpanes=0&scrollbar=1&view=FitH`
}

/**
 * Shows the real file in the browser’s own PDF viewer.
 */
export function DocumentViewer({ document, focusPage = null }: DocumentViewerProps) {
  const url = document?.viewUrl ?? null
  const name = document?.name ?? "Document"
  const typeName = document?.typeName ?? "Document"
  const isImage = /\.(jpe?g|png|webp|heic|gif)$/i.test(name)
  const isPdf = /\.pdf$/i.test(name)

  const fileHref = document?.id && isPdf ? `/api/documents/${document.id}/file` : url
  const page = focusPage && focusPage > 0 ? focusPage : null
  const pdfSrc = fileHref && isPdf ? pdfEmbedUrl(fileHref, page) : null
  const loadKey = `${document?.id ?? ""}:${pdfSrc ?? fileHref ?? ""}`
  const [loadedKey, setLoadedKey] = useState<string | null>(null)
  const loaded = loadedKey === loadKey

  return (
    <section aria-label="Source document" className="flex min-w-0 flex-[1.12_1_460px] flex-col gap-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 truncate">
          <b className="font-semibold">{typeName}</b>{" "}
          <span className="text-subtle">
            {document ? (document.pages === 1 ? "1 page" : `${document.pages} pages`) : ""}
            {page ? ` · page ${page}` : ""}
          </span>
        </p>
        {fileHref && (
          <a
            href={fileHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-field px-3.5 py-1.5 text-[15px] font-semibold text-brand hover:underline"
          >
            <Icon name="file" size={16} />
            Open
          </a>
        )}
      </div>

      <div className="relative h-[720px] overflow-hidden rounded-[14px] bg-[#d9dee7]">
        {!document || !fileHref ? (
          <p className="absolute inset-0 grid place-items-center px-8 text-center text-subtle">
            {document ? "This document's file is missing." : "Choose a document tab above."}
          </p>
        ) : isImage ? (
          <div className="absolute inset-0 overflow-auto p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fileHref}
              alt={name}
              onLoad={() => setLoadedKey(loadKey)}
              onError={() => setLoadedKey(loadKey)}
              className={`mx-auto block max-h-full max-w-full object-contain shadow-[0_10px_30px_rgba(12,26,50,0.22)] ${loaded ? "" : "opacity-0"}`}
            />
          </div>
        ) : isPdf && pdfSrc ? (
          <iframe
            key={loadKey}
            title={typeName}
            src={pdfSrc}
            onLoad={() => setLoadedKey(loadKey)}
            className={`absolute inset-0 size-full border-0 bg-white ${loaded ? "" : "opacity-0"}`}
          />
        ) : (
          <p className="absolute inset-0 grid place-items-center px-8 text-center">
            <a href={fileHref} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">
              Open {name}
            </a>
          </p>
        )}
        {fileHref && (isImage || (isPdf && pdfSrc)) && !loaded && <ViewerSkeleton />}
      </div>
    </section>
  )
}

/** Page-shaped placeholder shown in the viewer until the file itself has loaded. */
function ViewerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading the document"
      className="absolute inset-0 z-10 flex items-start justify-center overflow-hidden bg-[#d9dee7] px-8 py-8"
    >
      <div className="flex h-full w-full max-w-[520px] flex-col gap-4 rounded-sm bg-white px-10 py-12 shadow-[0_10px_30px_rgba(12,26,50,0.12)]">
        <Skeleton className="mx-auto h-4 w-2/3" />
        <Skeleton className="mx-auto h-3 w-1/2" />
        <Skeleton className="mt-6 h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-[92%]" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <Skeleton className="mt-4 h-3 w-full" />
        <Skeleton className="h-3 w-[88%]" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
  )
}
