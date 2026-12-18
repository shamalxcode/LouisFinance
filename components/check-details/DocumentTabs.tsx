"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"

import { fieldNeedsCheck } from "@/hooks/use-document-review"
import type { MatterDocumentView } from "@/lib/types"
import { cn } from "@/lib/utils"

interface DocumentTabsProps {
  documents: MatterDocumentView[]
  activeId: number | null
  confirmIds: Set<number>
  onSelect: (id: number) => void
}

function tabMeta(d: MatterDocumentView, confirmIds: Set<number>) {
  const pendingCount = d.fields.filter(fieldNeedsCheck).length
  const requiredPending = confirmIds.has(d.id)
  const suffix =
    pendingCount > 0
      ? ` · ${pendingCount} to check`
      : d.confirmed
        ? " · done"
        : requiredPending
          ? " · confirm"
          : ""
  return { pendingCount, requiredPending, suffix, mark: pendingCount > 0 }
}

function tabClass(active: boolean, mark: boolean, requiredPending: boolean) {
  return cn(
    "shrink-0 rounded-full border px-3.5 py-1.5 text-[15px] font-semibold whitespace-nowrap",
    active
      ? "border-navy bg-navy text-white"
      : mark
        ? "border-[#e0b62b] bg-highlight-soft text-ink"
        : requiredPending
          ? "border-brand bg-brand-wash text-ink"
          : "border-field bg-white text-ink hover:bg-row-hover",
  )
}

/**
 * One row of document pills. Tabs that do not fit go behind a ··· button
 * that opens a floating list of the rest.
 */
export function DocumentTabs({ documents, activeId, confirmIds, onSelect }: DocumentTabsProps) {
  const shellRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [visibleCount, setVisibleCount] = useState(documents.length)
  const [menuOpen, setMenuOpen] = useState(false)

  // Ascending by document type name (A–Z).
  const ordered = useMemo(() => {
    return [...documents].sort((a, b) =>
      (a.typeName ?? a.name ?? "").localeCompare(b.typeName ?? b.name ?? "", undefined, {
        sensitivity: "base",
        numeric: true,
      }),
    )
  }, [documents])

  useLayoutEffect(() => {
    const shell = shellRef.current
    const measure = measureRef.current
    if (!shell || !measure) return

    const fit = () => {
      const pills = Array.from(measure.querySelectorAll<HTMLElement>("[data-tab]"))
      const gap = 8
      const moreBtn = 48
      const available = shell.clientWidth
      if (available <= 0 || pills.length === 0) {
        setVisibleCount(pills.length)
        return
      }

      let used = 0
      let count = 0
      for (let i = 0; i < pills.length; i++) {
        const w = pills[i].offsetWidth
        const remainingAfter = pills.length - (i + 1)
        const needMore = remainingAfter > 0
        const next = used + (count > 0 ? gap : 0) + w + (needMore ? gap + moreBtn : 0)
        if (next > available) break
        used += (count > 0 ? gap : 0) + w
        count++
      }
      setVisibleCount(Math.max(count, pills.length > 0 ? 1 : 0))
    }

    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(shell)
    return () => ro.disconnect()
  }, [ordered])

  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false)
    }
    // Defer so the opening click does not immediately close the menu.
    const t = window.setTimeout(() => {
      document.addEventListener("pointerdown", onPointer)
    }, 0)
    document.addEventListener("keydown", onKey)
    return () => {
      window.clearTimeout(t)
      document.removeEventListener("pointerdown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [menuOpen])

  const shown = ordered.slice(0, visibleCount)
  const more = ordered.slice(visibleCount)

  const pick = (id: number) => {
    setMenuOpen(false)
    onSelect(id)
  }

  return (
    <div className="relative w-full min-w-0" aria-label="Documents on this matter">
      {/* Clipped measure row — must not widen the page (was causing horizontal scroll). */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div ref={measureRef} className="flex w-max gap-2 opacity-0">
          {ordered.map((d) => {
            const { suffix } = tabMeta(d, confirmIds)
            return (
              <span key={d.id} data-tab className={tabClass(false, false, false)}>
                {d.typeName ?? "Other"}
                {suffix}
              </span>
            )
          })}
        </div>
      </div>

      <div ref={shellRef} className="flex min-w-0 items-center gap-2">
        {/* Only the pills clip; the ··· menu sits outside so the dropdown is not cut off. */}
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
          {shown.map((d) => {
            const { mark, requiredPending, suffix } = tabMeta(d, confirmIds)
            const active = d.id === activeId
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => pick(d.id)}
                className={tabClass(active, mark, requiredPending)}
              >
                {d.typeName ?? "Other"}
                {suffix}
              </button>
            )
          })}
        </div>

        {more.length > 0 && (
          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              title={`${more.length} more documents`}
              onClick={() => setMenuOpen((v) => !v)}
              className={cn(
                "inline-flex h-[38px] min-w-[40px] items-center justify-center rounded-full border px-3 text-[18px] font-bold leading-none",
                menuOpen || more.some((d) => d.id === activeId)
                  ? "border-navy bg-navy text-white"
                  : "border-field bg-white text-ink hover:bg-row-hover",
              )}
            >
              ···
            </button>
            {menuOpen && (
              <ul
                role="menu"
                className="absolute top-[calc(100%+6px)] right-0 z-50 m-0 max-h-[min(360px,50vh)] w-[280px] list-none overflow-y-auto rounded-xl border border-field bg-white p-1.5 shadow-[0_12px_32px_rgba(18,32,58,0.22)]"
              >
                {more.map((d) => {
                  const { mark, requiredPending, suffix } = tabMeta(d, confirmIds)
                  const active = d.id === activeId
                  return (
                    <li key={d.id} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => pick(d.id)}
                        className={cn(
                          "flex w-full items-center rounded-lg px-3 py-2 text-left text-[14px] font-semibold",
                          active ? "bg-navy text-white" : "text-ink hover:bg-row-hover",
                          !active && mark && "bg-highlight-soft",
                          !active && !mark && requiredPending && "bg-brand-wash",
                        )}
                      >
                        <span className="min-w-0 truncate">
                          {d.typeName ?? "Other"}
                          {suffix}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
