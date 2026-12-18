import { LinkButton, TextLink } from "@/components/ui/text-link"
import { personFor, type AuditEntry } from "@/data/audit-log"
import { ROUTES } from "@/lib/routes"

interface AuditEntryRowProps {
  entry: AuditEntry
  canUndo: boolean
  wasUndone: boolean
  onUndo: () => void
}

/** One line of the audit log: time, person, what changed and where it came from. */
export function AuditEntryRow({ entry: r, canUndo, wasUndone, onUndo }: AuditEntryRowProps) {
  const automatic = r.who === "Automatic"
  const person = personFor(r.who, r.role)

  return (
    <div
      className="grid grid-cols-[4.2em_13.5em_minmax(0,1fr)_13em] items-start gap-x-6 gap-y-1.5 border-t border-line-soft py-[17px] max-[900px]:grid-cols-[4.2em_minmax(0,1fr)] max-[900px]:[&>:nth-child(n+3)]:col-[1/-1]"
    >
      <span className="leading-[30px] text-subtle">{r.time}</span>

      {!automatic && (
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className="grid size-[30px] flex-none place-items-center rounded-full text-xs font-bold"
            style={{ background: person.background, color: person.color }}
          >
            {person.initials}
          </span>
          <span className="min-w-0 leading-[1.3]">
            <span className="block font-semibold">{r.who}</span>
            <span className="block text-sm text-subtle">{person.role}</span>
          </span>
        </span>
      )}

      <div className={`flex min-w-0 flex-col gap-1.5 pt-[3px] ${automatic ? "col-span-2" : ""}`}>
        <span className="font-semibold">{r.title}</span>
        {(r.from || r.to) && (
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="text-subtle line-through decoration-field">{r.from || "Empty"}</span>
            <span className="text-subtle">became</span>
            <span className="rounded-[5px] bg-[#e3ecfc] px-2 py-0.5 font-semibold">{r.to || "Empty"}</span>
          </span>
        )}
        {r.note && <span className="text-[15px] text-subtle">{r.note}</span>}
      </div>

      <div className="flex flex-col items-start pt-[3px] text-[15px]">
        <span>{r.matter}</span>
        {r.source && (
          <TextLink href={r.href || ROUTES.checkDetails} className="font-normal">
            {r.source}
          </TextLink>
        )}
        {canUndo && (
          <LinkButton className="min-h-[34px] p-0" onClick={onUndo}>
            Put the old value back
          </LinkButton>
        )}
        {wasUndone && <span className="leading-[34px] text-subtle">Put back</span>}
      </div>
    </div>
  )
}
