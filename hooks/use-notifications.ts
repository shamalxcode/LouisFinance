"use client"

import { useEffect, useState } from "react"

import type { AppNotification } from "@/data/notifications"
import type { ActivityFeed } from "@/data/activity-feed"
import { useLive } from "@/hooks/use-live"

export type NotificationFilter = "all" | "mine"

const READ_KEY = "louis-finance-read-notices"

const readIds = (): Record<number, boolean> => {
  if (typeof window === "undefined") return {}
  try {
    const raw = JSON.parse(window.localStorage.getItem(READ_KEY) ?? "[]") as unknown
    if (!Array.isArray(raw)) return {}
    return Object.fromEntries(raw.filter((n): n is number => typeof n === "number").map((n) => [n, true]))
  } catch {
    return {}
  }
}

const storeIds = (read: Record<number, boolean>) => {
  try {
    window.localStorage.setItem(READ_KEY, JSON.stringify(Object.keys(read).map(Number)))
  } catch {
    // The badge still works for this visit if the browser refuses storage.
  }
}

/** The header bell. New events arrive every few seconds and stay unread until opened. */
export function useNotifications() {
  const feed = useLive<ActivityFeed>("/api/activity")
  const items = feed.data?.notices ?? []
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState<NotificationFilter>("all")
  const [read, setRead] = useState<Record<number, boolean>>({})

  useEffect(() => {
    setRead(readIds())
  }, [])

  const remember = (next: Record<number, boolean>) => {
    setRead(next)
    storeIds(next)
  }

  const isUnread = (n: AppNotification) => !read[n.id]
  const visible = items.filter((n) => filter === "all" || n.needsYou)

  return {
    open,
    filter,
    unreadCount: items.filter(isUnread).length,
    visible,
    isUnread,
    loading: feed.loading,
    setFilter,
    toggle: () => setOpen((o) => !o),
    close: () => setOpen(false),
    markAllRead: () => remember({ ...read, ...Object.fromEntries(items.map((n) => [n.id, true])) }),
    /** Marks one item read and closes the panel (used when following its link). */
    openItem: (id: number) => {
      remember({ ...read, [id]: true })
      setOpen(false)
    },
  }
}
