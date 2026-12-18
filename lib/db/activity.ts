import "server-only"

import type { ActivityFeed } from "@/data/activity-feed"
import type { AuditEntry, AuditKind } from "@/data/audit-log"
import type { AppNotification } from "@/data/notifications"
import { must } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"

interface ActivityRow {
  id: number
  happened_at: string
  kind: AuditKind
  actor: string
  actor_role: string
  matter_label: string
  title: string
  from_value: string | null
  to_value: string | null
  note: string | null
  source: string | null
  href: string | null
  needs_you: boolean
  field_id: number | null
  document_id: number | null
}

interface MatterLite {
  id: number
  client_name: string | null
  matter_number: string | null
  matter_ref: string
  origin_draft_id: number | null
  updated_at: string | null
  status: string
}

interface DocLite {
  id: number
  file_name: string
  uploaded_at: string
  matter: MatterLite | MatterLite[] | null
}

interface DraftLite {
  id: number
  draft_ref: string
  matter_number: string | null
  saved_at: string
  draft_file: { id: number }[] | null
}

const text = (v: string | null) => {
  const t = v?.trim()
  return t ? t : undefined
}

const labelOf = (m: { client_name: string | null; matter_number: string | null; matter_ref: string }) =>
  text(m.client_name) ?? text(m.matter_number) ?? m.matter_ref

const one = <T>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v)

const hrefFor = (draftId: number | null | undefined, path: "check" | "documents" | "draft") => {
  if (draftId == null) return "/matters"
  if (path === "documents") return `/matters/new/documents?draft=${draftId}`
  if (path === "draft") return `/matters/new?draft=${draftId}`
  return `/matters/new/check-details?draft=${draftId}`
}

/** Day heading for the audit log, a shorter day for the bell, and a clock time. */
export function when(iso: string) {
  const d = new Date(iso)
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  const date = d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const dayStart = new Date(d)
  dayStart.setHours(0, 0, 0, 0)
  const diff = Math.round((start.getTime() - dayStart.getTime()) / 86_400_000)
  const day = diff === 0 ? `Today, ${date}` : diff === 1 ? `Yesterday, ${date}` : date
  const short = diff === 0 ? "Today" : diff === 1 ? "Yesterday" : d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })
  return { day, short, time, at: d.getTime() }
}

const toEntry = (r: ActivityRow): AuditEntry => {
  const w = when(r.happened_at)
  return {
    id: String(r.id),
    day: w.day,
    time: w.time,
    who: r.actor,
    role: r.actor_role,
    kind: r.kind,
    matter: r.matter_label,
    title: r.title,
    from: text(r.from_value),
    to: text(r.to_value),
    note: text(r.note),
    source: text(r.source),
    href: text(r.href),
    fieldId: r.field_id ?? undefined,
    documentId: r.document_id ?? undefined,
    canUndo: r.field_id != null && r.document_id != null,
  }
}

interface BuiltNotice extends AppNotification {
  at: number
}

/** The audit log, plus the bell: things that need a person right now, then recent events. */
export async function loadActivity(): Promise<ActivityFeed> {
  const rows = must(
    await db().from("activity").select("*").order("happened_at", { ascending: false }).limit(200),
  ) as ActivityRow[] | null

  const entries = (rows ?? []).map(toEntry)

  const failed = must(
    await db()
      .from("matter")
      .select("id, client_name, matter_number, matter_ref, origin_draft_id, updated_at, status")
      .eq("status", "Failed"),
  ) as MatterLite[] | null

  const review = must(
    await db()
      .from("matter_document")
      .select("id, file_name, uploaded_at, matter(id, client_name, matter_number, matter_ref, origin_draft_id, updated_at, status)")
      .eq("status", "Needs review")
      .eq("is_deleted", false)
      .eq("confirmed", false)
      .order("uploaded_at", { ascending: false })
      .limit(20),
  ) as DocLite[] | null

  const drafts = must(
    await db()
      .from("draft")
      .select("id, draft_ref, matter_number, saved_at, draft_file(id)")
      .eq("is_archived", false)
      .order("saved_at", { ascending: false })
      .limit(40),
  ) as DraftLite[] | null

  const promoted = new Set(
    (
      (must(await db().from("matter").select("origin_draft_id")) as { origin_draft_id: number | null }[] | null) ?? []
    )
      .map((m) => m.origin_draft_id)
      .filter((id): id is number => id != null),
  )

  const notices: BuiltNotice[] = []
  const seen = new Set<string>()
  const push = (n: BuiltNotice, key: string) => {
    if (seen.has(key)) return
    seen.add(key)
    notices.push(n)
  }

  for (const m of failed ?? []) {
    const w = when(m.updated_at ?? new Date().toISOString())
    push(
      {
        id: 1_000_000_000 + m.id,
        day: w.short,
        time: w.time,
        title: "Reading failed",
        sub: labelOf(m),
        href: hrefFor(m.origin_draft_id, "check"),
        needsYou: true,
        at: w.at,
      },
      `fail:${m.id}`,
    )
  }

  for (const d of review ?? []) {
    const m = one(d.matter)
    if (!m) continue
    const w = when(d.uploaded_at)
    push(
      {
        id: 2_000_000_000 + d.id,
        day: w.short,
        time: w.time,
        title: `${d.file_name} needs a check`,
        sub: labelOf(m),
        href: hrefFor(m.origin_draft_id, "check"),
        needsYou: true,
        at: w.at,
      },
      `doc:${d.id}`,
    )
  }

  for (const d of (drafts ?? []).filter((d) => (d.draft_file?.length ?? 0) > 0 && !promoted.has(d.id)).slice(0, 8)) {
    const w = when(d.saved_at)
    push(
      {
        id: 3_000_000_000 + d.id,
        day: w.short,
        time: w.time,
        title: "Draft saved, not submitted",
        sub: text(d.matter_number) ?? d.draft_ref,
        href: hrefFor(d.id, "documents"),
        needsYou: true,
        at: w.at,
      },
      `draft:${d.id}`,
    )
  }

  for (const r of (rows ?? []).slice(0, 15)) {
    if (r.document_id != null && seen.has(`doc:${r.document_id}`) && r.needs_you) continue
    const w = when(r.happened_at)
    push(
      {
        id: r.id,
        day: w.short,
        time: w.time,
        title: r.title,
        sub: r.matter_label,
        href: text(r.href) ?? "/audit-log",
        needsYou: r.needs_you,
        at: w.at,
      },
      `act:${r.id}`,
    )
  }

  notices.sort((a, b) => b.at - a.at)

  return {
    entries,
    notices: notices.slice(0, 30).map((n) => ({
      id: n.id,
      day: n.day,
      time: n.time,
      title: n.title,
      sub: n.sub,
      href: n.href,
      needsYou: n.needsYou,
    })),
  }
}
