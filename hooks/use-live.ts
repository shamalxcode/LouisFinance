"use client"

import { useEffect } from "react"

import { useFetch } from "@/hooks/use-fetch"

const EVERY_MS = 5000

/** GET an /api route and refresh it while this tab is visible. */
export function useLive<T>(url: string | null) {
  const fetched = useFetch<T>(url)

  useEffect(() => {
    if (url === null) return
    const tick = () => {
      if (document.visibilityState === "visible") fetched.reload()
    }
    const id = window.setInterval(tick, EVERY_MS)
    document.addEventListener("visibilitychange", tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [url, fetched.reload])

  return fetched
}
