"use client"

import { useState } from "react"

import { BREAKDOWN_TABS } from "@/data/dashboard"
import { cn } from "@/lib/utils"

/** "Break it down": tabs switching between simple horizontal bar charts. */
export function BreakdownTabs() {
  const [index, setIndex] = useState(0)
  const tab = BREAKDOWN_TABS[index]
  const max = Math.max(...tab.rows.map(([, v]) => v))

  return (
    <section className="flex min-w-0 flex-[1.7_1_480px] flex-col gap-5">
      <h2>Break it down</h2>
      <div className="flex gap-6 overflow-x-auto border-b border-line">
        {BREAKDOWN_TABS.map((t, i) => (
          <button
            key={t.label}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={cn(
              "min-h-11 flex-none cursor-pointer border-0 border-b-[3px] bg-transparent px-0.5 text-[15px] font-semibold whitespace-nowrap hover:text-ink",
              i === index ? "border-brand text-ink" : "border-transparent text-subtle"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex min-h-[324px] flex-col gap-[13px]">
        {tab.rows.map(([label, value]) => (
          <div
            key={label}
            className="grid grid-cols-[minmax(0,15em)_minmax(0,1fr)_4em] items-center gap-4 text-[15px]"
          >
            <span>{label}</span>
            <span>
              <span
                className="block h-3.5 rounded-[3px] bg-brand transition-[width] duration-[550ms] ease-[cubic-bezier(.3,.8,.3,1)]"
                style={{ width: `${(value / max) * 100}%` }}
              />
            </span>
            <span className="text-right font-semibold">
              {value}
              {tab.unit}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
