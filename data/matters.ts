/* The Matter shape the Matters table and drawer use. Rows come from /api/matters (see hooks/use-matters.ts). */

import { ROUTES } from "@/lib/routes"
import type { MatterRow, MatterStatusName } from "@/lib/types"

export type MatterStatus = MatterStatusName

/** The tabs on the Matters page, in order (after "All"). */
export const MATTER_STATUSES: MatterStatus[] = ["Draft", "Submitted", "Failed"]

/** Badge and tab colours. `bg` fills the pill; `solid` fills the selected tab. */
export const STATUS_BADGE: Record<MatterStatus, { bg: string; fg: string; solid: string }> = {
  Draft: { bg: "#D4DFF0", fg: "#1A3054", solid: "#2E4568" },
  Submitted: { bg: "#C6EBD6", fg: "#0E643C", solid: "#17704F" },
  Failed: { bg: "#F6C9C9", fg: "#9B1C18", solid: "#B42318" },
}

export interface Matter {
  /** Unique in the table: "matter-12" or "draft-5". */
  id: string
  kind: MatterRow["kind"]
  /** Database id inside its own table. */
  rawId: number
  /** Id the documents screen is opened with (null for a matter that was not made from a draft). */
  draftId: number | null
  name: string
  ref: string
  type: string
  legalStatus: string
  product: string
  status: MatterStatus
  /** 0 = not calculated yet. */
  claimValue: number
  /** How the documents arrived. */
  source: "Bundle" | "Individual files" | "Not added yet"
  /** e.g. "08 Dec" (year is added by the UI). */
  date: string
  time: string
  /** Sort key: the higher the number the more recently updated. */
  order: number
}

const DAY_MONTH = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" })
const HOUR_MINUTE = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })

export function toMatter(row: MatterRow): Matter {
  const when = new Date(row.updatedAt)
  return {
    id: `${row.kind}-${row.rawId}`,
    kind: row.kind,
    rawId: row.rawId,
    draftId: row.draftId,
    name: row.name,
    ref: row.ref,
    type: row.type,
    legalStatus: row.legalStatus,
    product: row.product,
    status: row.status,
    claimValue: 0,
    source: !row.hasDocuments ? "Not added yet" : row.hasBundle ? "Bundle" : "Individual files",
    date: DAY_MONTH.format(when),
    time: HOUR_MINUTE.format(when),
    order: when.getTime(),
  }
}

/** Where "Continue" / the file icon takes you for this row: its documents screen. */
export function addDocumentsHref(m: Matter) {
  return m.draftId === null ? ROUTES.addDocuments : `${ROUTES.addDocuments}?draft=${m.draftId}`
}

/** The questions step for this row (drafts only: a matter's answers are fixed once documents are in). */
export function editAnswersHref(m: Matter) {
  return m.kind === "draft" ? `${ROUTES.newMatter}?draft=${m.rawId}` : ROUTES.newMatter
}

/** The review screen for the values the AI read. */
export function checkDetailsHref(draftId: number) {
  return `${ROUTES.checkDetails}?draft=${draftId}`
}
