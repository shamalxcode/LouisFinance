import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/text-link"
import { CONFIDENCE_THRESHOLD, CONFIDENCE_WARN, isLowConfidence } from "@/lib/ai/confidence"
import { cn } from "@/lib/utils"

interface FieldEditorProps {
  label: string
  /** What the AI originally read. */
  aiValue: string | null
  /** AI confidence 0–100, when known. */
  confidence?: number | null
  /** 1-based page the value was read from. */
  page?: number | null
  /** Why this field is being checked, when it is. */
  reason?: string | null
  needsCheck: boolean
  draft: string
  changed: boolean
  busy: boolean
  onDraft: (value: string) => void
  onConfirm: () => void
  onClose: () => void
}

/** The open row: shows what was read, why it may be doubtful, and an edit box. */
export function FieldEditor({
  label,
  aiValue,
  confidence = null,
  page = null,
  reason,
  needsCheck,
  draft,
  changed,
  busy,
  onDraft,
  onConfirm,
  onClose,
}: FieldEditorProps) {
  const low = isLowConfidence(confidence)
  const warn = confidence !== null && confidence >= CONFIDENCE_WARN && confidence < CONFIDENCE_THRESHOLD

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onConfirm()
      }}
      className="mt-1.5 mb-2.5 flex animate-[drop_.25s_ease-out] flex-col gap-3.5 rounded-xl border-2 border-navy bg-white px-5 pt-[18px] pb-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <label htmlFor="field-value" className="text-[17px] font-bold">
            {label}
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {page != null && page > 0 && (
              <span className="rounded-md border border-field bg-[#eef2f8] px-2.5 py-1 text-[13px] font-semibold text-ink">
                Page {page}
              </span>
            )}
            {confidence !== null && (
              <span
                className={cn(
                  "inline-flex min-w-[3.25rem] items-center justify-center rounded-md px-2.5 py-1 text-[13px] font-bold tabular-nums",
                  !low && !warn && "bg-[#e6f4ee] text-[#17704F]",
                  warn && "bg-[#fcf1df] text-[#8a5a00]",
                  low && "bg-[#fde8e8] text-red-700",
                )}
              >
                {Math.round(confidence)}% sure
              </span>
            )}
          </div>
        </div>
        <LinkButton className="min-h-8 shrink-0" onClick={onClose} disabled={busy}>
          Close
        </LinkButton>
      </div>
      <div className={`rounded-lg px-4 py-2 ${needsCheck ? "bg-highlight-soft" : "bg-[#eef2f8]"}`}>
        <span className="text-[13px] text-ink-soft">
          As read from the document
          {page != null && page > 0 ? ` · page ${page}` : ""}
        </span>
        <span className="block font-hand text-[28px] leading-9 font-semibold text-[#22407a] [overflow-wrap:anywhere]">
          {aiValue?.trim() || "Nothing was read"}
        </span>
      </div>
      {needsCheck && reason && <p className="text-[15px]">{reason}</p>}
      <input
        id="field-value"
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
        disabled={busy}
        className="h-[50px] w-full rounded-[9px] border border-field px-3.5 text-[17px] font-semibold"
      />
      <div className="flex flex-wrap gap-2.5">
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? "Saving…" : changed ? "Save change" : needsCheck ? "It is right as is" : "Looks right"}
        </Button>
      </div>
    </form>
  )
}
