"use client"

import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/ui/pagination"
import { useMatters } from "@/hooks/use-matters"
import { useMattersTable } from "@/hooks/use-matters-table"
import { MatterDrawer } from "./MatterDrawer"
import { MattersDataTable } from "./MattersDataTable"
import { MattersToolbar } from "./MattersToolbar"

/** Search + filters + table + pagination + details drawer. */
export function MattersView() {
  const { matters, loading, error, reload } = useMatters()
  const table = useMattersTable(matters, loading)
  const { state } = table

  if (error) {
    return (
      <div role="alert" className="flex max-w-xl flex-col items-start gap-3 rounded-xl border border-field bg-white px-6 py-5">
        <h2 className="text-[20px]">We couldn&apos;t load your matters</h2>
        <p className="text-subtle">{error}</p>
        <Button onClick={reload}>Try again</Button>
      </div>
    )
  }

  return (
    <>
      <MattersToolbar
        query={state.query}
        filter={state.filter}
        countFor={table.countFor}
        onQuery={table.setQuery}
        onFilter={table.setFilter}
      />
      <MattersDataTable
        rows={table.rows}
        loading={state.loading}
        onSort={table.sortBy}
        onOpen={table.openDetails}
        onClear={table.clearFilters}
        noMatters={matters.length === 0}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-subtle">
          {loading
            ? "Loading your matters..."
            : table.total
              ? `Showing ${table.from} to ${table.to} of ${table.total}.`
              : "Nothing to show."}
        </p>
        <Pagination page={state.page} pageCount={table.pageCount} onPageChange={table.goToPage} />
      </div>
      <MatterDrawer matter={table.openMatter} onClose={table.closeDetails} />
    </>
  )
}
