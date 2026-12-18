import { Icon } from "@/components/ui/icon"
import { CONFIDENCE_THRESHOLD, CONFIDENCE_WARN, isLowConfidence } from "@/lib/ai/confidence"
import { cn } from "@/lib/utils"

interface FieldRowProps {
  label: string
  value: string
  /** AI confidence 0–100, when known. */
  confidence?: number | null
  /** 1-based page the value was read from. */
  page?: number | null
  /** The reader's original value when the user changed it. */
  previousValue?: string
  needsCheck: boolean
  confirmed: boolean
  onOpen: () => void
}

function confidenceTone(confidence: number | null) {
  if (confidence === null) return null
  if (isLowConfidence(confidence)) return "low" as const
  if (confidence < CONFIDENCE_THRESHOLD && confidence >= CONFIDENCE_WARN) return "warn" as const
  return "ok" as const
}

/** A closed row in the details list. */
export function FieldRow({
  label,
  value,
  confidence = null,
  page = null,
  previousValue,
  needsCheck,
  confirmed,
  onOpen,
}: FieldRowProps) {
  const tone = confidenceTone(confidence)

  return (
    <button
      type="button"
      onClick={onOpen}
      className="grid min-h-[58px] w-full cursor-pointer grid-cols-[9.5em_minmax(0,1fr)_auto] items-center gap-3 border-0 border-t border-line bg-transparent px-3 py-2.5 text-left hover:bg-row-hover"
    >
      <span className="text-[15px] text-subtle">{label}</span>
      <span className="min-w-0">
        <span
          className={cn(
            "block font-semibold [overflow-wrap:anywhere]",
            (tone === "low" || tone === "warn") && "text-[#8a5a00]",
          )}
        >
          {value || "—"}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-2">
          {page != null && page > 0 && (
            <span className="text-[13px] font-semibold text-ink">Page {page}</span>
          )}
          {confidence !== null && (
            <span
              className={cn(
                "inline-flex min-w-[3.25rem] items-center justify-center rounded-md px-2 py-0.5 text-[13px] font-bold tabular-nums",
                tone === "ok" && "bg-[#e6f4ee] text-[#17704F]",
                tone === "warn" && "bg-[#fcf1df] text-[#8a5a00]",
                tone === "low" && "bg-[#fde8e8] text-red-700",
              )}
              aria-label={`${Math.round(confidence)} percent confidence`}
            >
              {Math.round(confidence)}%
            </span>
          )}
          {previousValue && (
            <span className="text-[13px] text-subtle">Changed from {previousValue}</span>
          )}
        </span>
      </span>
      <span className="shrink-0">
        {needsCheck ? (
          <span className="rounded-md bg-highlight px-2.5 py-[3px] text-sm font-semibold">Check</span>
        ) : confirmed ? (
          <span className="block animate-pop text-success">
            <Icon name="check" />
          </span>
        ) : (
          <span className="text-sm font-semibold text-brand">Open</span>
        )}
      </span>
    </button>
  )
}
