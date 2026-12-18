import { ProblemBadge, ReadBadge } from "@/components/documents/StatusBadge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { SYSTEMS, XERO_INDEX } from "@/data/systems"
import type { RunState } from "@/hooks/use-send-to-systems"
import { cn } from "@/lib/utils"

interface SystemListProps {
  selected: number
  included: boolean[]
  run: RunState[]
  started: boolean
  needsAccount: boolean
  onSelect: (i: number) => void
  onToggle: (i: number) => void
  onRetry: (i: number) => void
}

/** One row per system: tick box, name, live status. */
export function SystemList({ selected, included, run, started, needsAccount, onSelect, onToggle, onRetry }: SystemListProps) {
  return (
    <div>
      {SYSTEMS.map((system, i) => {
        const state = run[i]
        const running = started && included[i]
        const sending = running && typeof state === "number"
        const ok = running && state === "ok"
        const bad = running && state === "bad"

        const subtitle = !running
          ? started
            ? "Not sent"
            : i === XERO_INDEX && needsAccount
              ? "Choose an account first"
              : system.summary
          : state === "ok"
            ? system.confirmation
            : state === "bad"
              ? "The folder was renamed. Nothing was saved."
              : `Sending ${Math.round(state as number)}%`

        return (
          <div
            key={system.name}
            className={cn(
              "flex items-center gap-3.5 border-t border-line-soft px-3.5 py-4",
              i === selected && "rounded-[10px] border-transparent bg-brand-tint"
            )}
          >
            {!running && (
              <input
                type="checkbox"
                checked={included[i]}
                onChange={() => onToggle(i)}
                aria-label={`Send to ${system.name}`}
                className="m-0 size-[22px] flex-none accent-brand"
              />
            )}
            {sending && <Spinner className="size-[22px]" />}
            {ok && <ReadBadge className="size-6 flex-none" />}
            {bad && <ProblemBadge className="size-6 flex-none" />}
            <button
              type="button"
              aria-pressed={i === selected}
              onClick={() => onSelect(i)}
              className="group min-h-11 min-w-0 flex-1 cursor-pointer border-0 bg-transparent py-1 text-left"
            >
              <b className="text-[17px] font-semibold group-hover:underline">{system.name}</b>
              <span className="block text-[15px] text-subtle">{subtitle}</span>
              {sending && (
                <span className="mt-2 block h-1.5 overflow-hidden rounded-[3px] bg-[#d3dbe8]">
                  <span
                    className="block h-1.5 bg-brand transition-[width] duration-100 ease-linear"
                    style={{ width: `${state}%` }}
                  />
                </span>
              )}
            </button>
            {bad && (
              <Button onClick={() => onRetry(i)}>
                Try again
              </Button>
            )}
          </div>
        )
      })}
    </div>
  )
}
