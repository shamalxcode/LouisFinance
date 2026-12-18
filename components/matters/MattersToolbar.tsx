import { Icon } from "@/components/ui/icon"
import { Chip } from "@/components/ui/chip"
import { MATTER_STATUSES, STATUS_BADGE } from "@/data/matters"
import type { StatusFilter } from "@/hooks/use-matters-table"

interface MattersToolbarProps {
  query: string
  filter: StatusFilter
  countFor: (f: StatusFilter) => number
  onQuery: (q: string) => void
  onFilter: (f: StatusFilter) => void
}

const FILTERS: StatusFilter[] = ["All", ...MATTER_STATUSES]

/** Search box and status filter chips above the table. */
export function MattersToolbar({ query, filter, countFor, onQuery, onFilter }: MattersToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative max-w-[380px] flex-[1_1_280px]">
        <span className="absolute top-3 left-3.5 text-subtle">
          <Icon name="search" />
        </span>
        <input
          aria-label="Search matters"
          type="search"
          placeholder="Client, reference or date"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          className="h-11 w-full rounded-[10px] border border-field pr-3.5 pl-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => {
          const tone = f === "All" ? null : STATUS_BADGE[f]
          const on = filter === f
          return (
            <Chip
              key={f}
              active={on}
              onClick={() => onFilter(f)}
              style={
                tone
                  ? {
                      backgroundColor: on ? tone.solid : tone.bg,
                      color: on ? "#ffffff" : tone.fg,
                      borderColor: on ? tone.solid : tone.bg,
                    }
                  : undefined
              }
            >
              {f} {countFor(f)}
            </Chip>
          )
        })}
      </div>
    </div>
  )
}
