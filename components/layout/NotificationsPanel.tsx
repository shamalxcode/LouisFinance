"use client"

import Link from "next/link"

import type { AppNotification } from "@/data/notifications"
import type { NotificationFilter } from "@/hooks/use-notifications"
import { Chip } from "@/components/ui/chip"
import { LinkButton } from "@/components/ui/text-link"
import { cn } from "@/lib/utils"

interface NotificationsPanelProps {
  items: AppNotification[]
  filter: NotificationFilter
  isUnread: (n: AppNotification) => boolean
  onFilter: (f: NotificationFilter) => void
  onMarkAllRead: () => void
  onOpenItem: (id: number) => void
  onClose: () => void
}

/** Dropdown panel opened from the bell in the header. */
export function NotificationsPanel({
  items,
  filter,
  isUnread,
  onFilter,
  onMarkAllRead,
  onOpenItem,
  onClose,
}: NotificationsPanelProps) {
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
        className="absolute top-[calc(100%+8px)] right-[max(16px,calc(50%-628px))] w-[min(440px,calc(100%-32px))] animate-drop overflow-hidden rounded-[14px] bg-white text-ink shadow-[0_24px_60px_rgba(12,26,50,0.32)]"
      >
        <div className="flex items-center justify-between gap-3 pt-5 pr-5 pb-3 pl-6">
          <h2>Notifications</h2>
          <LinkButton onClick={onMarkAllRead}>Mark all as read</LinkButton>
        </div>
        <div className="flex gap-2 border-b border-line-soft px-6 pb-3.5">
          <Chip active={filter === "all"} onClick={() => onFilter("all")}>
            All
          </Chip>
          <Chip active={filter === "mine"} onClick={() => onFilter("mine")}>
            Needs you
          </Chip>
        </div>
        <div className="max-h-[520px] overflow-y-auto pb-2">
          {items.length === 0 && <p className="px-6 py-8 text-subtle">Nothing new yet.</p>}
          {items.map((n, i) => {
            const showDay = i === 0 || n.day !== items[i - 1].day
            return (
              <div key={n.id}>
                {showDay && <p className="px-6 pt-4 pb-1 text-[13px] text-subtle">{n.day}</p>}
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
