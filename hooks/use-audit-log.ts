"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { api } from "@/lib/api/client"
import type { AuditEntry, AuditKind } from "@/data/audit-log"
import type { ActivityFeed } from "@/data/activity-feed"
import { useLive } from "@/hooks/use-live"

const COPY_MESSAGE_MS = 2500
const PAGE_SIZE = 10

const toTsv = (entries: AuditEntry[]) => {
  const quote = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`
  const header = ["Day", "Time", "Who", "Type", "Matter", "What", "From", "To", "Note", "Source"]
  return [header, ...entries.map((r) => [r.day, r.time, r.who, r.kind, r.matter, r.title, r.from, r.to, r.note, r.source])]
    .map((row) => row.map(quote).join("\t"))
    .join("\n")
}

/** The live audit log: filters, putting a value back, and copying the rows. */
export function useAuditLog() {
  const feed = useLive<ActivityFeed>("/api/activity")
  const all = useMemo(() => feed.data?.entries ?? [], [feed.data])
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState<"All" | AuditKind>("All")
  const [page, setPage] = useState(0)
  const [undone, setUndone] = useState<Record<string, boolean>>({})
  const [undoError, setUndoError] = useState("")
  const [copyMessage, setCopyMessage] = useState("")
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(copyTimer.current), [])

  const q = query.trim().toLowerCase()
  const matched = all.filter(
    (r) =>
      (kind === "All" || r.kind === kind) &&
      (!q || [r.who, r.title, r.from, r.to, r.note, r.source, r.matter].join(" ").toLowerCase().includes(q)),
  )
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const start = currentPage * PAGE_SIZE
  const entries = matched.slice(start, start + PAGE_SIZE)

  const undo = async (r: AuditEntry) => {
    if (!r.canUndo || r.fieldId == null || r.documentId == null || undone[r.id]) return
    setUndoError("")
    try {
      await api(`/api/documents/${r.documentId}/fields/${r.fieldId}`, {
        method: "PATCH",
        body: { value: r.from ?? null },
      })
      setUndone((u) => ({ ...u, [r.id]: true }))
      feed.reload()
    } catch (e) {
      setUndoError(e instanceof Error ? e.message : "That value could not be put back.")
    }
  }

  const copy = async () => {
    const show = (m: string) => {
      setCopyMessage(m)
      clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopyMessage(""), COPY_MESSAGE_MS)
    }
    try {
      await navigator.clipboard.writeText(toTsv(matched))
      show("Copied, paste into Excel")
    } catch {
      show("Copying is blocked here")
    }
  }

  const hasFilters = query.trim() !== "" || kind !== "All"

  return {
    loading: feed.loading,
    error: feed.error,
    query,
    kind,
    entries,
    matchedCount: matched.length,
    totalCount: all.length,
    page: currentPage,
    pageCount,
    from: matched.length === 0 ? 0 : start + 1,
    to: Math.min(matched.length, start + PAGE_SIZE),
    setPage,
    copyMessage,
    undoError,
    hasFilters,
    canUndo: (r: AuditEntry) => !!r.canUndo && !undone[r.id],
    wasUndone: (r: AuditEntry) => !!undone[r.id],
    setQuery: (value: string) => {
      setQuery(value)
      setPage(0)
    },
    setKind: (value: "All" | AuditKind) => {
      setKind(value)
      setPage(0)
    },
    clearFilters: () => {
      setQuery("")
      setKind("All")
      setPage(0)
    },
    undo,
    copy,
  }
}
