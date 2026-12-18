import { OTHER } from "@/lib/ai/vocabulary"

import type { PageGuess } from "@/lib/ai/classify-pages"

export interface DocumentGroup {
  /** Document type name, or OTHER when nothing matched. */
  type: string
  /** Pages of the uploaded file that make up this document, ascending. */
  pages: number[]
  /** Average confidence over the pages, 0–100 (PWA scale). */
  confidence: number
}

/**
 * Stage 2: turn per-page guesses into documents.
 *  - Consecutive pages of the same type are one document.
 *  - A run of "Other" pages straight after a recognised document is folded into it, because a
 *    continuation page (a signature page, an annexure) often has nothing the AI can recognise.
 *  - "Other" pages at the very start stay as their own document.
 *  - A bundle may repeat a type (two affidavits), so the same type later on starts a new document.
 */
export function detectBundles(pages: PageGuess[]): DocumentGroup[] {
  const groups: { type: string; pages: PageGuess[] }[] = []

  for (const p of [...pages].sort((a, b) => a.page - b.page)) {
    const last = groups[groups.length - 1]
    if (!last) {
      groups.push({ type: p.type, pages: [p] })
    } else if (p.type === last.type) {
      last.pages.push(p)
    } else if (p.type === OTHER) {
      // Fold into the previous document (a recognised one, or an earlier run of "Other").
      last.pages.push(p)
    } else {
      groups.push({ type: p.type, pages: [p] })
    }
  }

  return groups.map((g) => ({
    type: g.type,
    pages: g.pages.map((p) => p.page),
    confidence: g.pages.reduce((t, p) => t + p.confidence, 0) / g.pages.length,
  }))
}
