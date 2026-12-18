/**
 * Confidence rules aligned with christopher.finance.pwa (AI Matter).
 * Scale is 0–100. Below the threshold a page type is rejected and a field needs a human check.
 */

/** Minimum confidence to accept a page category or treat a field as trustworthy (PWA: 85). */
export const CONFIDENCE_THRESHOLD = 85

/** Soft amber band in the PWA UI (70–84). */
export const CONFIDENCE_WARN = 70

/**
 * Normalize model confidence to 0–100 (one decimal), matching the PWA.
 * Accepts 0–1 fractions if the model slips, or 0–100 already.
 */
export function toConfidencePct(raw: number | null | undefined): number {
  const n = Number(raw)
  if (!Number.isFinite(n) || n <= 0) return 0
  const pct = n > 0 && n <= 1 ? n * 100 : n
  return Math.round(Math.min(100, pct) * 10) / 10
}

/** True when a field/page needs human attention under PWA rules. */
export function isLowConfidence(pct: number | null | undefined): boolean {
  return pct !== null && pct !== undefined && pct < CONFIDENCE_THRESHOLD
}

/** Document status from overall confidence (PWA: ≥ 85 is good). */
export function statusFromConfidence(pct: number, isOther: boolean): "Analysed" | "Needs review" {
  if (isOther) return "Needs review"
  return pct >= CONFIDENCE_THRESHOLD ? "Analysed" : "Needs review"
}

/** Prefer average of field confidences when present (PWA Documents list), else page-group average. */
export function documentConfidencePct(
  fieldPcts: number[],
  pageGroupPct: number,
): number {
  if (fieldPcts.length > 0) {
    const avg = fieldPcts.reduce((t, c) => t + c, 0) / fieldPcts.length
    return Math.round(avg)
  }
  return Math.round(pageGroupPct)
}
