"use client"

import { useEffect, useState } from "react"
import Link from "next/link"

import type { AppNotification } from "@/data/notifications"
import { LinkButton } from "@/components/ui/text-link"
import { cn } from "@/lib/utils"

interface NotificationsPanelProps {
  items: AppNotification[]
  isUnread: (n: AppNotification) => boolean
  onMarkAllRead: () => void
  onOpenItem: (id: number) => void
  onClose: () => void
}

/** Dropdown panel opened from the bell in the header. */
export function NotificationsPanel({
  items,
  isUnread,
  onMarkAllRead,
  onOpenItem,
  onClose,
}: NotificationsPanelProps) {
  const [maxHeight, setMaxHeight] = useState<number>()

  useEffect(() => {
    const fit = () => {
      const header = document.querySelector("header")
      const below = header?.getBoundingClientRect().bottom ?? 84
      setMaxHeight(Math.max(180, window.innerHeight - below - 16))
    }
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  return (
    <>
      <button
        type="button"
        aria-label="Close notifications"
        onClick={onClose}
        className="fixed inset-0 cursor-default border-0 bg-[rgba(12,26,50,0.28)]"
      />
      <section
        aria-label="Notifications"
        style={maxHeight ? { maxHeight } : undefined}
        className="absolute top-[calc(100%+8px)] right-[max(16px,calc(50%-628px))] z-40 flex max-h-[calc(100dvh-7.5rem)] w-[min(440px,calc(100%-32px))] animate-drop flex-col overflow-hidden rounded-[14px] bg-white text-ink shadow-[0_24px_60px_rgba(12,26,50,0.32)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-6 py-4">
          <h2>Notifications</h2>
          <LinkButton onClick={onMarkAllRead}>Mark all as read</LinkButton>
        </div>
        <div className="min-h-0 overflow-y-auto">
          {items.length === 0 && <p className="px-6 py-8 text-subtle">Nothing new yet.</p>}
          {items.map((n, i) => {
            const showDay = i === 0 || n.day !== items[i - 1].day
            return (
              <div key={n.id}>
                {showDay && (
                  <p className="sticky top-0 border-b border-line bg-[#e7eef8] px-6 py-2 text-[13px] font-bold tracking-[0.01em] text-navy">
                    {n.day}
                  </p>
                )}
                <Link
                  href={n.href}
                  onClick={() => onOpenItem(n.id)}
                  className="flex items-start gap-3 px-6 py-3 no-underline hover:bg-[#f1f4f9]"
                >
                  <span
                    className={cn("mt-2 size-[9px] flex-none rounded-[5px]", isUnread(n) && "bg-brand")}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink">{n.title}</span>
                    <span className="block text-sm text-subtle">{n.sub}</span>
                  </span>
                  <span className="text-[13px] whitespace-nowrap text-subtle">{n.time}</span>
                </Link>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}
