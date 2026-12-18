import { Icon } from "@/components/ui/icon"
import type { Connection, ConnectionGroup } from "@/data/connections"
import { cn } from "@/lib/utils"

interface ConnectionListProps {
  groups: ConnectionGroup[]
  selectedName: string
  live: Record<string, boolean>
  isVendor: (c: Connection) => boolean
  onSelect: (name: string) => void
}

/** Connection rows grouped by category. */
export function ConnectionList({ groups, selectedName, live, isVendor, onSelect }: ConnectionListProps) {
  return (
    <div className="flex min-w-0 flex-[1.45_1_460px] flex-col gap-[26px]">
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="px-3.5 pb-2.5 text-[18px]">{g.title}</h2>
          {g.items.map((c) => {
            const connected = !!live[c.name]
            const selected = selectedName === c.name
            return (
              <button
                key={c.name}
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect(c.name)}
                className={cn(
                  "grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_11.5em_22px] items-center gap-x-[18px] gap-y-1 border-0 border-t border-line-soft bg-transparent p-3.5 text-left max-[600px]:grid-cols-[minmax(0,1fr)_22px]",
                  selected
                    ? "rounded-[10px] border-transparent bg-brand-tint shadow-[inset_0_0_0_2px_#1F56C0]"
                    : "hover:bg-row-hover"
                )}
              >
                <span className="min-w-0">
                  <span className="block text-[17px] font-semibold">{c.name}</span>
                  <span className="block text-[15px] text-subtle">{c.gets}</span>
                </span>
                <span
                  className={cn(
                    "flex items-center gap-2 text-[15px] max-[600px]:row-start-2",
                    connected ? "font-semibold text-success" : "text-ink-soft"
                  )}
                >
                  {connected && <Icon name="check" size={18} />}
                  {connected ? (isVendor(c) ? "Requested" : "Connected") : c.kind}
                </span>
                <span className="text-subtle">
                  <Icon name="chevronRight" />
                </span>
              </button>
            )
          })}
        </section>
      ))}
    </div>
  )
}
