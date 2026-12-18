import { Icon } from "@/components/ui/icon"
import { Chip } from "@/components/ui/chip"
import { AUDIT_KINDS, type AuditKind } from "@/data/audit-log"

interface AuditFiltersProps {
  query: string
  kind: "All" | AuditKind
  onQuery: (v: string) => void
  onKind: (v: "All" | AuditKind) => void
}

/** Search and type filters. */
export function AuditFilters({ query, kind, onQuery, onKind }: AuditFiltersProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative max-w-[330px] flex-[1_1_240px]">
        <span className="absolute top-3 left-3.5 text-subtle">
          <Icon name="search" />
        </span>
        <input
          aria-label="Search the audit log"
          type="search"
          placeholder="Name, value or document"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          className="h-11 w-full rounded-[10px] border border-field pr-3.5 pl-11"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {AUDIT_KINDS.map((k) => (
          <Chip key={k} active={kind === k} onClick={() => onKind(k)}>
            {k}
          </Chip>
        ))}
      </div>
    </div>
  )
}
