import { Icon } from "@/components/ui/icon"
import { ACCEPTED_FILES } from "@/hooks/use-matter-upload"
import { cn } from "@/lib/utils"
import type { MatterDocumentView } from "@/lib/types"

const iconClass =
  "grid size-11 cursor-pointer place-items-center rounded-full text-brand hover:bg-[#e7eefb] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#6c9bf0]"

/** "1.2 s", "45 s", or "2 m 5 s". An unknown time is a dash. */
export function formatDuration(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return "—"
  if (ms < 1000) return `${Math.max(0, Math.round(ms))} ms`
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)} s`
  const minutes = Math.floor(seconds / 60)
  const rest = Math.round(seconds % 60)
  return `${minutes} m ${rest} s`
}

export function formatTokens(n: number | null): string {
  if (n === null || !Number.isFinite(n)) return "—"
  return Math.round(n).toLocaleString("en-GB")
}

/** Upload time, processing time and tokens for one document. */
export function DocStats({ doc }: { doc: MatterDocumentView }) {
  return (
    <span className="mt-1 block text-[13px] leading-5 text-subtle">
      Upload {formatDuration(doc.uploadMs)} · Processing {formatDuration(doc.processingMs)} · {formatTokens(doc.tokens)} tokens
    </span>
  )
}

/** View opens the file. Browse replaces it, or adds one when the row is empty. */
export function DocActions({
  title,
  viewUrl,
  busy,
  onBrowse,
}: {
  title: string
  viewUrl: string | null
  busy: boolean
  onBrowse: (file: File) => void
}) {
  return (
    <span className="flex items-center">
      {viewUrl && (
        <a href={viewUrl} target="_blank" rel="noreferrer" aria-label={`View ${title}`} className={iconClass}>
          <Icon name="eye" />
        </a>
      )}
      <label className={cn("relative", busy && "pointer-events-none opacity-40")}>
        <input
          type="file"
          disabled={busy}
          aria-label={`Browse for ${title}`}
          accept={ACCEPTED_FILES}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ""
            if (file) onBrowse(file)
          }}
          className="peer absolute size-px opacity-0"
        />
        <span className={cn(iconClass, "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#6c9bf0]")}>
          <Icon name="upload" />
        </span>
      </label>
    </span>
  )
}
