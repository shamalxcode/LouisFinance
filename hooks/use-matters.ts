"use client"

import { useMemo } from "react"

import { toMatter, type Matter } from "@/data/matters"
import { useFetch } from "@/hooks/use-fetch"
import type { MatterRow } from "@/lib/types"

/** The matters (and unfinished drafts) from the database, newest first. */
export function useMatters() {
  const { data, error, loading, reload } = useFetch<MatterRow[]>("/api/matters")
  const matters = useMemo<Matter[]>(() => (data ?? []).map(toMatter), [data])
  return { matters, error, loading, reload }
}
