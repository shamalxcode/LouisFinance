"use client"

import { useCallback, useEffect, useState } from "react"

import { api } from "@/lib/api/client"

interface Settled<T> {
  url: string
  key: string
  data?: T
  error?: string
}

/**
 * GET an /api route. Pass `null` to skip. The result belongs to the URL it was fetched for, so
 * changing the URL shows `loading` again instead of the previous answer. Calling `reload` keeps
 * the previous answer on screen (`refreshing` is true) until the new one arrives.
 */
export function useFetch<T>(url: string | null) {
  const [nonce, setNonce] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)
  const key = url === null ? "" : `${url}#${nonce}`

  useEffect(() => {
    if (url === null) return
    let live = true
    api<T>(url)
      .then((data) => live && setSettled({ url, key, data }))
      .catch((e: Error) => live && setSettled({ url, key, error: e.message }))
    return () => {
      live = false
    }
  }, [url, key])

  const fresh = settled && settled.key === key ? settled : null
  const sameUrl = settled && url !== null && settled.url === url ? settled : null
  const reload = useCallback(() => setNonce((n) => n + 1), [])

  return {
    data: (fresh ?? sameUrl)?.data,
    error: fresh?.error,
    loading: url !== null && sameUrl === null,
    refreshing: url !== null && fresh === null && sameUrl !== null,
    reload,
  }
}
