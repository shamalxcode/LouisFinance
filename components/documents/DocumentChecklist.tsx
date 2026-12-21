import { Spinner } from "@/components/ui/spinner"
import type { Checklist, ChecklistRow } from "@/lib/checklist"
import { DocActions, DocStats } from "./DocActions"
import { EmptyBadge, ProblemBadge, ReadBadge } from "./StatusBadge"

interface DocumentChecklistProps {
  checklist: Checklist
  /** Something is being read, so an empty slot may be about to be filled. */
  busy: boolean
  onBrowse: (file: File, slotId: number, replaceDocumentId?: number) => void
}

function Row({
  row,
  busy,
  onBrowse,
}: {
  row: ChecklistRow
  busy: boolean
  onBrowse: (file: File, slotId: number, replaceDocumentId?: number) => void
}) {
  return (
    <div className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 border-t border-line py-[13px]">
      <span>
        {row.state === "none" && (busy ? <Spinner className="size-[26px]" /> : <EmptyBadge />)}
        {row.state === "ok" && <ReadBadge />}
        {row.state === "check" && <ProblemBadge />}
      </span>
      <span className="min-w-0">
        <span className="block font-semibold break-words">{row.title}</span>
        <span className="block text-sm [overflow-wrap:anywhere] text-subtle">{row.subtitle}</span>
        {row.document && <DocStats doc={row.document} />}
      </span>
      <DocActions
        title={row.title}
        viewUrl={row.document?.viewUrl ?? null}
        busy={busy}
        onBrowse={(file) => onBrowse(file, row.slotId, row.document?.id)}
      />
    </div>
  )
}

/** "Documents needed": one row per required document with its current state, and the extras the AI found. */
export function DocumentChecklist({ checklist, busy, onBrowse }: DocumentChecklistProps) {
  const always = checklist.rows.filter((r) => r.group === "always")
  const oneOf = checklist.rows.filter((r) => r.group === "one_of")
  const optional = checklist.rows.filter((r) => r.group === "optional")

  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 pb-3">
        <h2 className="min-w-0">Documents needed</h2>
        <span className="shrink-0 text-subtle">
          {checklist.met} of {checklist.total}
        </span>
      </div>
      {always.map((r) => (
        <Row key={r.key} row={r} busy={busy} onBrowse={onBrowse} />
      ))}
      {oneOf.length > 0 && (
        <>
          <p className="border-t border-line pt-[13px] pb-1 font-semibold text-subtle">
            {always.length > 0 ? "And any one of these" : "Any one of these"}
          </p>
          {oneOf.map((r) => (
            <Row key={r.key} row={r} busy={busy} onBrowse={onBrowse} />
          ))}
        </>
      )}
      {optional.length > 0 && (
        <>
          <p className="border-t border-line pt-[13px] pb-1 font-semibold text-subtle">Optional</p>
          {optional.map((r) => (
            <Row key={r.key} row={r} busy={busy} onBrowse={onBrowse} />
          ))}
        </>
      )}
      {checklist.rows.length === 0 && (
        <p className="border-t border-line pt-[13px] text-subtle">No documents are required for this legal status.</p>
      )}
    </section>
  )
}
