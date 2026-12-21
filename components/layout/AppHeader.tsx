"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { Logo } from "@/components/brand/Logo"
import { Icon } from "@/components/ui/icon"
import { useNotifications } from "@/hooks/use-notifications"
import { ROUTES } from "@/lib/routes"
import { cn } from "@/lib/utils"
import { MAIN_NAV, isNavActive } from "./nav-config"
import { NotificationsPanel } from "./NotificationsPanel"

const iconButton =
  "relative grid size-11 cursor-pointer place-items-center rounded-[22px] border-0 bg-transparent text-white no-underline hover:bg-navy-active hover:text-white"

/** Navy top bar: logo, main navigation, notifications and account. */
export function AppHeader() {
  const pathname = usePathname()
  const notifications = useNotifications()
  const { open, close } = notifications
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)

  // Esc closes the panel or the account menu.
  useEffect(() => {
    if (!open && !accountOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      close()
      setAccountOpen(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, accountOpen, close])

  useEffect(() => {
    if (!accountOpen) return
    const onPointer = (e: MouseEvent) => {
      if (!accountRef.current?.contains(e.target as Node)) setAccountOpen(false)
    }
    document.addEventListener("mousedown", onPointer)
    return () => document.removeEventListener("mousedown", onPointer)
  }, [accountOpen])

  const { unreadCount } = notifications

  // The dashboard layout can stay mounted while the login page is shown, so close the menu on every route change.
  useEffect(() => {
    setAccountOpen(false)
  }, [pathname])

  return (
    <header className="sticky top-0 z-30 shrink-0 bg-navy text-white">
      <div className="mx-auto flex min-h-[76px] w-full max-w-[1560px] flex-wrap items-center gap-x-8 gap-y-2 px-5 py-2 sm:px-6">
        <Link href={ROUTES.dashboard} aria-label="Louis Finance, dashboard" className="flex items-center">
          <Logo tone="light" className="h-12" />
        </Link>

        <nav
          aria-label="Main"
          className="flex min-w-0 flex-[1_1_500px] gap-1 overflow-x-auto [scrollbar-width:none] max-[900px]:order-3 max-[900px]:basis-full max-[900px]:pb-2.5"
        >
          {MAIN_NAV.map((item) => {
            const active = isNavActive(item, pathname)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex-none rounded-lg px-3 text-[15px] leading-11 whitespace-nowrap no-underline hover:bg-navy-hover hover:text-white",
                  active ? "bg-navy-active font-semibold text-white" : "text-sky-light"
                )}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setAccountOpen(false)
              notifications.toggle()
            }}
            aria-expanded={open}
            aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
            className={iconButton}
          >
            <Icon name="bell" />
            {unreadCount > 0 && (
              <span className="absolute top-[3px] right-px h-[19px] min-w-[19px] rounded-[10px] bg-highlight px-[5px] text-center text-xs leading-[19px] font-bold text-navy">
                {unreadCount}
              </span>
            )}
          </button>
          <div ref={accountRef} className="relative">
            <button
              type="button"
              onClick={() => {
                close()
                setAccountOpen((v) => !v)
              }}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              aria-label="Your account"
              className={iconButton}
            >
              <Icon name="user" />
            </button>
            {accountOpen && (
              <div
                role="menu"
                className="absolute top-[calc(100%+8px)] right-0 z-40 min-w-[160px] rounded-[10px] border border-line bg-white py-1.5 shadow-[0_12px_28px_rgba(18,41,77,0.18)]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setAccountOpen(false)
                    window.location.assign(ROUTES.signIn)
                  }}
                  className="block w-full cursor-pointer border-0 bg-transparent px-4 py-2.5 text-left text-[15px] font-semibold text-ink hover:bg-brand-wash"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {open && (
        <NotificationsPanel
          items={notifications.items}
          isUnread={notifications.isUnread}
          onMarkAllRead={notifications.markAllRead}
          onOpenItem={notifications.openItem}
          onClose={close}
        />
      )}
    </header>
  )
}
