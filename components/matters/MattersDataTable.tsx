import Link from "next/link"

import { Button, ButtonLink } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Skeleton } from "@/components/ui/skeleton"
import { addDocumentsHref, type Matter } from "@/data/matters"
import type { SortKey } from "@/hooks/use-matters-table"
import { ROUTES } from "@/lib/routes"
import { StatusTag } from "./StatusTag"

const th = "border-b border-field pr-3 text-left text-sm font-semibold text-ink-soft"
const td = "border-b border-line-soft py-[13px] pr-3 text-left align-middle text-[15px] font-normal text-ink group-hover:bg-[#f5f8fd]"
/** Direct icon buttons in the Action column. */
const actionButton =
  "grid size-9 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-ink-soft hover:bg-brand-tint hover:text-brand"
const note = "block text-sm text-subtle"

const GHOST_WIDTHS = ["72%", "84%", "66%", "58%", "80%", "76%"]

interface MattersDataTableProps {
  rows: Matter[]
  loading: boolean
  onSort: (key: SortKey, firstDir: 1 | -1) => void
  onOpen: (id: string) => void
  onClear: () => void
  /** There are no matters at all (as opposed to none matching the search). */
  noMatters?: boolean
}

function SortHeader({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-sm font-semibold text-ink-soft hover:text-ink"
    >
      {label} <Icon name="sort" size={16} />
    </button>
  )
}

/** Matters table with loading rows, sortable headers and an empty state. */
export function MattersDataTable({ rows, loading, onSort, onOpen, onClear, noMatters = false }: MattersDataTableProps) {
  const empty = !loading && rows.length === 0

  return (
    <div>
      <table className="w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th scope="col" className={th} style={{ width: "12%" }}>
              Action
            </th>
            <th scope="col" className={th} style={{ width: "24%" }}>
              <SortHeader label="Client" onClick={() => onSort("name", 1)} />
            </th>
            <th scope="col" className={th} style={{ width: "20%" }}>
              <SortHeader label="Matter" onClick={() => onSort("type", 1)} />
            </th>
            <th scope="col" className={th} style={{ width: "16%" }}>
              Legal status
            </th>
            <th scope="col" className={th} style={{ width: "16%" }}>
              Where it is
            </th>
            <th scope="col" className={th} style={{ width: "12%" }}>
              <SortHeader label="Updated" onClick={() => onSort("order", -1)} />
            </th>
          </tr>
        </thead>
        <tbody>
          {loading &&
            GHOST_WIDTHS.map((w, i) => (
              <tr key={i}>
                <td className={td}>
                  <div className="flex items-center gap-1">
                    <Skeleton className="size-9 rounded-lg" />
                    <Skeleton className="size-9 rounded-lg" />
                  </div>
                </td>
                <th scope="row" className={td}>
                  <Skeleton className="mb-2 h-4" style={{ width: w }} />
                  <Skeleton className="h-3 w-[40%]" />
                </th>
                <td className={td}>
                  <Skeleton className="mb-2 h-4" style={{ width: `${50 + ((i * 17) % 35)}%` }} />
                  <Skeleton className="h-3 w-1/2" />
                </td>
                <td className={td}>
                  <Skeleton className="h-4 w-[70%]" />
                </td>
                <td className={td}>
                  <Skeleton className="h-7 w-24 rounded-full" />
                </td>
                <td className={td}>
                  <Skeleton className="mb-2 h-4 w-20" />
                  <Skeleton className="h-3 w-12" />
                </td>
              </tr>
            ))}

          {!loading &&
            rows.map((m) => (
              <tr key={m.id} className="group">
                <td className={td}>
                  {m.status !== "Failed" && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        title="View details"
                        aria-label={`View details for ${m.name}, ${m.ref}`}
                        onClick={() => onOpen(m.id)}
                        className={actionButton}
                      >
                        <Icon name="eye" />
                      </button>
                      <Link
                        href={addDocumentsHref(m)}
                        title="Upload documents"
                        aria-label={`Upload documents for ${m.name}, ${m.ref}`}
                        className={actionButton}
                      >
                        <Icon name="file" />
                      </Link>
                    </div>
                  )}
                </td>
                <th scope="row" className={td}>
                  {m.status === "Failed" ? (
                    <span className="font-semibold">{m.name}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpen(m.id)}
                      className="min-h-6 cursor-pointer border-0 bg-transparent p-0 text-left font-semibold hover:text-brand hover:underline"
                    >
                      {m.name}
                    </button>
                  )}
                  <span className={note}>{m.ref}</span>
                </th>
                <td className={td}>
                  {m.type}
                  <span className={note}>{m.product}</span>
                </td>
                <td className={td}>{m.legalStatus}</td>
                <td className={td}>
                  <StatusTag status={m.status} />
                </td>
                <td className={`${td} whitespace-nowrap`}>
                  {m.date} 2026
                  <span className={note}>{m.time}</span>
                </td>
              </tr>
            ))}
        </tbody>
      </table>

      {empty && noMatters && (
        <div className="flex flex-col items-start gap-3.5 py-14">
          <h2>No matters yet</h2>
          <p className="text-subtle">Start a new matter and it will show up here, even before you add documents.</p>
          <ButtonLink variant="primary" href={ROUTES.newMatter}>
            Start new matter
          </ButtonLink>
        </div>
      )}
      {empty && !noMatters && (
        <div className="flex flex-col items-start gap-3.5 py-14">
          <h2>No matters match that search</h2>
          <p className="text-subtle">Check the spelling, or clear the search and filters.</p>
          <Button onClick={onClear}>Clear search</Button>
        </div>
      )}
    </div>
  )
}
