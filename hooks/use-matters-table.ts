"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import type { Matter, MatterStatus } from "@/data/matters"

export const PAGE_SIZE = 10

export type StatusFilter = "All" | MatterStatus
export type SortKey = "name" | "type" | "claimValue" | "order"

interface TableState {
  query: string
  filter: StatusFilter
  page: number
  sortKey: SortKey
  sortDir: 1 | -1
  loading: boolean
  openId: string | null
}

const REFRESH_MS = 380

/**
 * Search, filter, sort and pagination for the matters table, plus the brief "loading" state
 * the design shows after each change. `fetching` is true while the rows are still being fetched.
 */
export function useMattersTable(matters: Matter[], fetching = false) {
  const [state, setState] = useState<TableState>({
    query: "",
    filter: "All",
    page: 0,
    sortKey: "order",
    sortDir: -1,
    loading: false,
    openId: null,
  })
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const settle = useCallback((ms: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setState((s) => ({ ...s, loading: false })), ms)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  /** Apply a change and show the loading rows briefly. */
  const refresh = (patch: Partial<TableState>) => {
    setState((s) => ({ ...s, ...patch, loading: true }))
    settle(REFRESH_MS)
  }

  const filtered = useMemo(() => {
    const q = state.query.trim().toLowerCase()
    const list = matters.filter(
      (m) =>
        (state.filter === "All" || m.status === state.filter) &&
        (!q || `${m.name} ${m.ref} ${m.date} 2026`.toLowerCase().includes(q))
    )
    return list.slice().sort((a, b) => {
      const x = a[state.sortKey]
      const y = b[state.sortKey]
      return (x > y ? 1 : x < y ? -1 : 0) * state.sortDir
    })
  }, [matters, state.query, state.filter, state.sortKey, state.sortDir])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const start = state.page * PAGE_SIZE

  return {
    state: { ...state, loading: state.loading || fetching },
    rows: filtered.slice(start, start + PAGE_SIZE),
    total: filtered.length,
    from: start + 1,
    to: Math.min(filtered.length, start + PAGE_SIZE),
    pageCount,
    isFirstPage: state.page === 0,
    isLastPage: state.page >= pageCount - 1,
    openMatter: matters.find((m) => m.id === state.openId) ?? null,
    countFor: (f: StatusFilter) => (f === "All" ? matters.length : matters.filter((m) => m.status === f).length),

    setQuery: (query: string) => setState((s) => ({ ...s, query, page: 0 })),
    clearFilters: () => setState((s) => ({ ...s, query: "", filter: "All", page: 0 })),
    setFilter: (filter: StatusFilter) => refresh({ filter, page: 0 }),
    sortBy: (key: SortKey, firstDir: 1 | -1) =>
      refresh({ sortKey: key, sortDir: state.sortKey === key ? (-state.sortDir as 1 | -1) : firstDir, page: 0 }),
    goToPage: (page: number) => refresh({ page }),
    openDetails: (id: string) => setState((s) => ({ ...s, openId: id })),
    closeDetails: () => setState((s) => ({ ...s, openId: null })),
  }
}
