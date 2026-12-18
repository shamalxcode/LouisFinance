"use client"

import { useState } from "react"
import Link from "next/link"

import { Chip } from "@/components/ui/chip"
import { STAGES, TOTAL_MATTERS, TOTAL_VALUE } from "@/data/dashboard"
import { formatMoney } from "@/lib/format"
import { ROUTES } from "@/lib/routes"

type Measure = "count" | "value"

/** "Where your matters are": a proportional bar plus a stat per stage. */
export function MatterStages() {
  const [measure, setMeasure] = useState<Measure>("count")
  const byValue = measure === "value"

  return (
    <section className="flex flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Where your matters are</h2>
        <div className="flex gap-2" role="group" aria-label="Measure by">
          <Chip active={!byValue} onClick={() => setMeasure("count")}>
            By number
          </Chip>
          <Chip active={byValue} onClick={() => setMeasure("value")}>
            By value
          </Chip>
        </div>
      </div>

      <div className="flex gap-[3px] overflow-hidden rounded-[10px]">
        {STAGES.map((s) => (
          <Link
            key={s.title}
            href={ROUTES.matters}
            aria-label={`${s.title}, ${s.count} matters`}
            style={{ flexGrow: byValue ? s.value / 1e6 : s.count, background: s.color }}
            className="block h-[72px] min-w-[10px] basis-0 transition-[flex-grow] duration-[600ms] ease-[cubic-bezier(.3,.8,.3,1)] hover:brightness-110"
          />
        ))}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-x-8">
        {STAGES.map((s) => (
          <Link
            key={s.title}
            href={ROUTES.matters}
            className="group flex flex-col gap-0.5 border-t border-line py-3.5 text-ink no-underline hover:text-ink"
          >
            <span className="flex items-center gap-2.5 font-semibold">
              <span className="size-3.5 rounded-[3px]" style={{ background: s.color }} />
              {s.title}
            </span>
            <span className="flex items-baseline gap-2.5">
              <span className="text-[32px] leading-[1.3] font-bold tracking-[-0.02em]">
                {byValue ? formatMoney(s.value) : s.count}
              </span>
              <span className="text-subtle">
                {byValue
                  ? `${((s.value / TOTAL_VALUE) * 100).toFixed(0)}% of value`
                  : `${((s.count / TOTAL_MATTERS) * 100).toFixed(0)}% of matters`}
              </span>
            </span>
            <span className="text-[15px] text-brand group-hover:underline">{s.actionLabel}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
