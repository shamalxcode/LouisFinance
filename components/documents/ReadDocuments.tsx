import type { MatterDocumentView } from "@/lib/types"
import { DocActions, DocStats } from "./DocActions"
import { ProblemBadge, ReadBadge } from "./StatusBadge"

/** Documents the checklist did not claim: open one, or replace it. */
export function ReadDocuments({
  documents,
  title = "Other documents we found",
  busy,
  onBrowse,
}: {
  documents: MatterDocumentView[]
  title?: string
  busy: boolean
  onBrowse: (file: File, replaceDocumentId: number) => void
}) {
  if (!documents.length) return null
  return (
    <section aria-live="polite">
      <h2 className="pb-3">{title}</h2>
      {documents.map((d) => {
        const review = d.status === "Needs review" && !d.confirmed
        const name = d.typeName ?? "Other document"
        return (
          <div
            key={d.id}
            className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3.5 border-t border-line py-[13px]"
          >
            <span>{review ? <ProblemBadge /> : <ReadBadge />}</span>
            <span className="min-w-0">
              <span className="block font-semibold">{name}</span>
              <span className="block text-sm [overflow-wrap:anywhere] text-subtle">
                {d.name}
                {d.pages === 1 ? ", 1 page" : `, ${d.pages} pages`}
                {d.confidence !== null && `, ${Math.round(d.confidence)}% sure`}
                {review && ". Please check it"}
              </span>
              <DocStats doc={d} />
            </span>
            <DocActions
              title={name}
              viewUrl={d.viewUrl}
              busy={busy}
              onBrowse={(file) => onBrowse(file, d.id)}
            />
          </div>
        )
      })}
    </section>
  )
}
