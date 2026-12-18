/* Live audit trail. Rows come from /api/activity. */

export type AuditKind = "Details" | "Documents" | "Status" | "Sent" | "Access"

export interface AuditEntry {
  id: string
  /** Group heading, e.g. "Today, 18 December 2026". */
  day: string
  time: string
  who: string
  role: string
  kind: AuditKind
  /** Matter the change belongs to. */
  matter: string
  title: string
  /** For changes: the old and new value. */
  from?: string
  to?: string
  note?: string
  /** Where the evidence comes from. */
  source?: string
  href?: string
  fieldId?: number
  documentId?: number
  /** This change wrote a stored value, so it can be put back. */
  canUndo?: boolean
}

export interface Person {
  role: string
  initials: string
  background: string
  color: string
}

export const PEOPLE: Record<string, Person> = {
  You: { role: "Signed-in user", initials: "Y", background: "#12294D", color: "#fff" },
  Automatic: { role: "No person involved", initials: "A", background: "#E6E9EE", color: "#12203A" },
}

/** A face for a name we have met, or a plain one for anyone else. */
export function personFor(name: string, role: string): Person {
  const known = PEOPLE[name]
  if (known) return { ...known, role: role || known.role }
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "?"
  return { role: role || "Signed-in user", initials, background: "#1F56C0", color: "#fff" }
}

export const AUDIT_KINDS: Array<"All" | AuditKind> = ["All", "Details", "Documents", "Status", "Sent", "Access"]
