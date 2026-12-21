"use client"

import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuditLog } from "@/hooks/use-audit-log"
import { AuditEntryRow } from "./AuditEntryRow"
import { AuditFilters } from "./AuditFilters"

const GHOST_WIDTHS = [46, 38, 52, 34, 48, 40, 30, 44]

/** Filterable list of who changed what, with undo and copy-to-spreadsheet. */
export function AuditLogView() {
  const log = useAuditLog()

  return (
    <>
      <PageHeader
        className="[&>div]:gap-2"
        title="Audit log"
        description="Who changed what, and when. New entries appear here on their own, as the work is saved."
        action={<Button onClick={log.copy}>{log.copyMessage || "Copy as a spreadsheet"}</Button>}
      />

      <AuditFilters query={log.query} kind={log.kind} onQuery={log.setQuery} onKind={log.setKind} />

      {log.undoError && <p className="mt-3 text-sm text-subtle">{log.undoError}</p>}

      {log.loading ? (
        <div role="status" aria-label="Loading the audit log" className="flex flex-col pt-2">
          <Skeleton className="mt-4 mb-2 h-5 w-16" />
          {GHOST_WIDTHS.map((w, i) => (
            <div
              key={i}
              className="grid grid-cols-[4.2em_13.5em_minmax(0,1fr)] items-center gap-x-6 border-t border-line-soft py-4"
            >
              <Skeleton className="h-4 w-10" />
              <span className="flex items-center gap-2.5">
                <Skeleton className="size-[30px] rounded-full" />
                <span className="flex flex-col gap-1.5">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </span>
              </span>
              <span className="flex flex-col gap-1.5">
                <Skeleton className="h-4" style={{ width: `${w}%` }} />
                <Skeleton className="h-3 w-32" />
              </span>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div aria-live="polite">
            {log.entries.map((r, i) => {
              const showDay = i === 0 || r.day !== log.entries[i - 1].day
              return (
                <div key={r.id}>
                  {showDay && <h2 className="pt-[22px] pb-2.5 text-[18px]">{r.day}</h2>}
                  <AuditEntryRow
                    entry={r}
                    canUndo={log.canUndo(r)}
                    wasUndone={log.wasUndone(r)}
                    onUndo={() => log.undo(r)}
                  />
                </div>
              )
            })}
            {log.entries.length === 0 &&
              (log.hasFilters ? (
                <div className="flex flex-col items-start gap-3.5 py-12">
                  <h2>Nothing matches those filters</h2>
                  <Button onClick={log.clearFilters}>Clear filters</Button>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-2 py-12">
                  <h2>Nothing has been recorded yet</h2>
                  <p className="text-subtle">Saving a draft, reading a document, or submitting a matter shows up here.</p>
                </div>
              ))}
          </div>
          {log.matchedCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-subtle">
                {log.matchedCount === log.totalCount
                  ? `Showing ${log.from} to ${log.to} of ${log.matchedCount} entries.`
                  : `Showing ${log.from} to ${log.to} of ${log.matchedCount} matching entries (${log.totalCount} in all).`}
              </p>
              <Pagination page={log.page} pageCount={log.pageCount} onPageChange={log.setPage} />
            </div>
          )}
        </>
      )}
    </>
  )
}
