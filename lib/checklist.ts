import type { MatterDocumentView, RequiredDocument } from "@/lib/types"

export interface ChecklistRow {
  /** The Synaps document type id (the slot), as a string. */
  key: string
  slotId: number
  title: string
  group: "always" | "one_of" | "optional"
  /** none = nothing yet; ok = a document fills it; check = it does, but a person still has to look at it. */
  state: "none" | "ok" | "check"
  subtitle: string
  /** The document that fills this slot (to open it). */
  document?: MatterDocumentView
  /** False when the slot has no AI document type, so only a hand-pinned document can fill it. */
  readable: boolean
}

export interface Checklist {
  rows: ChecklistRow[]
  /** How many requirements are met. An "any one of these" group counts once. */
  met: number
  total: number
  /** Every requirement has a document. */
  complete: boolean
  /** Complete, and every one of those documents has been confirmed by a person. */
  reviewed: boolean
  /** Documents that fill no slot (other things in the bundle, or pages the AI could not place). */
  extras: MatterDocumentView[]
}

const pagesText = (n: number) => (n === 1 ? "1 page" : `${n} pages`)

/**
 * Turns the matter's requirement slots plus its documents into the checklist.
 * A slot is filled by a document pinned to it by hand, otherwise by a document of its (mapped)
 * AI type. A document pinned to one slot never fills a different slot by type.
 */
export function buildChecklist(required: RequiredDocument[], documents: MatterDocumentView[]): Checklist {
  const pinned = new Map<number, MatterDocumentView>()
  const byType = new Map<number, MatterDocumentView>()
  for (const d of documents) {
    // A later file wins, so Browse replaces what the row shows.
    if (d.slotId !== null) pinned.set(d.slotId, d)
    else if (d.documentTypeId !== null) byType.set(d.documentTypeId, d)
  }

  const rows: ChecklistRow[] = required.map((r) => {
    const readable = r.documentTypeId !== null
    const doc = pinned.get(r.synapsDoctypeId) ?? (readable ? byType.get(r.documentTypeId as number) : undefined)
    const review = doc ? !doc.confirmed && doc.status === "Needs review" : false
    return {
      key: String(r.synapsDoctypeId),
      slotId: r.synapsDoctypeId,
      title: r.name,
      group: r.kind,
      state: !doc ? "none" : review ? "check" : "ok",
      subtitle: doc
        ? `${doc.name}, ${pagesText(doc.pages)}${review ? ". Please check it" : ""}`
        : readable
          ? "Not added yet"
          : "Not added yet. Add it with Browse",
      document: doc,
      readable,
    }
  })

  // Optional slots are shown, but never count toward complete / send-for-review.
  const always = rows.filter((r) => r.group === "always")
  const oneOf = rows.filter((r) => r.group === "one_of")
  const filled = (r: ChecklistRow) => r.state !== "none"
  const met = always.filter(filled).length + (oneOf.some(filled) ? 1 : 0)
  const total = always.length + (oneOf.length ? 1 : 0)
  const complete = total > 0 && met >= total

  // For "reviewed": every always-required document, and the one-of document that was supplied.
  // Optional documents are ignored here.
  const counted = [...always, ...oneOf.filter(filled).slice(0, 1)]
  const reviewed = complete && counted.every((r) => r.document?.confirmed === true)

  const used = new Set(rows.flatMap((r) => (r.document ? [r.document.id] : [])))
  return { rows, met, total, complete, reviewed, extras: documents.filter((d) => !used.has(d.id)) }
}
