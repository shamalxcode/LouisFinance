"use client"

import { CLAIM_VALUE_PARTS, CLAIM_VALUE_TOTAL } from "@/data/claim-value"
import { useCountUp } from "@/hooks/use-count-up"
import { formatMoneyExact } from "@/lib/format"
import { ROUTES } from "@/lib/routes"
import { TextLink } from "@/components/ui/text-link"

/** Big estimate (counts up), a proportional bar and the list of parts. */
export function ValueBreakdown() {
  const total = useCountUp(CLAIM_VALUE_TOTAL)

  return (
    <section className="flex min-w-0 flex-[1.7_1_480px] flex-col gap-6">
      <div>
        <p className="text-subtle">Estimated claim value</p>
        <p className="text-[clamp(40px,5.4vw,68px)] leading-[1.1] font-bold tracking-[-0.035em]">
          {formatMoneyExact(total)}
        </p>
      </div>

      <div aria-hidden="true" className="flex h-14 animate-grow gap-[3px] overflow-hidden rounded-lg">
        {CLAIM_VALUE_PARTS.map((p) => (
          <span
            key={p.title}
            className="block min-w-1 basis-0 transition-[opacity,flex-grow] duration-500"
            style={{ flexGrow: p.amount / 1e4, background: p.color }}
          />
        ))}
      </div>

      <div>
        {CLAIM_VALUE_PARTS.map((p) => (
          <div
            key={p.title}
            className="grid grid-cols-[16px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 border-t border-line py-[15px]"
          >
            <span className="size-3.5 rounded-[3px]" style={{ background: p.color }} />
            <span>
              <span className="font-semibold">{p.title}</span>
              <span className="block text-[15px] text-subtle">
                From the{" "}
                <TextLink href={ROUTES.checkDetails} className="font-normal">
                  {p.source}
                </TextLink>
              </span>
            </span>
            <span className="text-[17px] font-semibold">{formatMoneyExact(p.amount)}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
