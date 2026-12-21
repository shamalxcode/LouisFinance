"use client"

import { useState } from "react"

import { Button, buttonStyles } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Spinner } from "@/components/ui/spinner"
import { ACCEPTED_FILES, type UploadItem } from "@/hooks/use-matter-upload"
import { MAX_UPLOAD_BYTES } from "@/lib/types"
import { cn } from "@/lib/utils"
import { ProblemBadge, ReadBadge } from "./StatusBadge"

interface DocumentDeskProps {
  items: UploadItem[]
  /** Documents already on the matter (from earlier visits). */
  documentCount: number
  onFiles: (files: File[]) => void
  onRetry: (key: string) => void
  onDismiss: (key: string) => void
  className?: string
}

const FAN = [
  { x: -1, text: "$8,500" },
  { x: 1, text: "14/03/2025" },
  { x: 0, text: "E G Moretti" },
]

const MAX_MB = Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)

const SCAN_STEPS = ["Uploading", "Scanning", "Reading", "Saving"] as const

function scanStep(item: UploadItem) {
  if (item.phase === "uploading") return 0
  if (item.progress < 45) return 1
  if (item.progress < 92) return 2
  return 3
}

/** Live picture of the files being sent and read: a page under a moving scan line, with the percent. */
function ScanProgress({ items }: { items: UploadItem[] }) {
  const working = items.filter((i) => i.phase === "uploading" || i.phase === "reading")
  const lead = working[0]
  if (!lead) return null
  const counted = items.filter((i) => i.phase !== "failed")
  const percent = counted.length
    ? Math.round(counted.reduce((sum, i) => sum + (i.phase === "done" ? 100 : i.progress), 0) / counted.length)
    : 0
  const step = scanStep(lead)
  const doneCount = counted.filter((i) => i.phase === "done").length

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[12px] bg-white/10 px-3 py-2 sm:px-4"
    >
      <div className="flex w-full max-w-[680px] items-center gap-3 sm:gap-5">
        <div className="relative aspect-[100/132] h-[clamp(64px,30cqh,120px)] shrink-0 overflow-hidden rounded-[4px] bg-white shadow-[0_12px_28px_rgba(0,0,0,0.28)]">
          <span className="absolute top-[9%] left-[10%] h-[5%] w-[36%] rounded-sm bg-navy" />
          <span className="absolute top-[22%] right-[10%] left-[10%] h-[3.5%] rounded-sm bg-[#d5dbe6]" />
          <span className="absolute top-[32%] right-[16%] left-[10%] h-[3.5%] rounded-sm bg-[#d5dbe6]" />
          <span className="absolute top-[42%] right-[12%] left-[10%] h-[3.5%] rounded-sm bg-[#d5dbe6]" />
          <span className="absolute top-[52%] left-[10%] h-[3.5%] w-[42%] rounded-sm bg-[#d5dbe6]" />
          <span className="absolute top-[62%] right-[10%] left-[10%] h-[3.5%] rounded-sm bg-[#d5dbe6]" />
          <span className="absolute top-[72%] right-[20%] left-[10%] h-[3.5%] rounded-sm bg-[#d5dbe6]" />
          <span className="absolute top-[82%] right-[28%] left-[10%] h-[3.5%] rounded-sm bg-[#d5dbe6]" />
          <span className="beam scan-beam" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="min-w-0">
            <p className="truncate text-[16px] leading-tight font-semibold">{lead.name}</p>
            <p className="truncate text-sm leading-snug text-sky-light" title={lead.stage}>
              {lead.stage}
              {counted.length > 1 ? ` · ${doneCount} of ${counted.length} files read` : ""}
            </p>
          </div>

          <div>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
              <span className="text-sky-light">{SCAN_STEPS[step]}</span>
              <span className="text-[18px] leading-none font-bold tabular-nums">{percent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Upload and reading progress"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 overflow-hidden rounded-full bg-navy-line"
            >
              <span
                className="block h-2.5 rounded-full bg-[#8FB1E3] transition-[width] duration-500 ease-out"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>

          <ol className="relative m-0 flex list-none justify-between gap-1 p-0">
            <span aria-hidden="true" className="absolute top-[9px] right-[12%] left-[12%] h-px bg-white/20" />
            {SCAN_STEPS.map((label, i) => (
              <li
                key={label}
                className={cn(
                  "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 text-center text-[11px] leading-tight",
                  i <= step ? "font-semibold text-white" : "text-sky-light",
                )}
              >
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-full text-[10px] font-bold",
                    i < step ? "bg-[#8FB1E3] text-navy" : i === step ? "bg-white text-navy" : "bg-navy text-sky-light ring-1 ring-white/25",
                  )}
                >
                  {i < step ? "✓" : i + 1}
                </span>
                <span>{label}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  )
}

/** The "Choose files" button: a visually hidden file input with a styled label. */
function ChooseFiles({
  children,
  variant,
  onFiles,
}: {
  children: React.ReactNode
  variant: "onDark" | "ghostOnDark"
  onFiles: (files: File[]) => void
}) {
  return (
    <label className="relative">
      <input
        type="file"
        multiple
        accept={ACCEPTED_FILES}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          // Clear it so choosing the same file again still fires a change.
          e.target.value = ""
          onFiles(files)
        }}
        className="peer absolute size-px opacity-0"
      />
      <span
        className={cn(
          buttonStyles({ variant }),
          "peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#6c9bf0]",
        )}
      >
        <Icon name="upload" />
        {children}
      </span>
    </label>
  )
}

/**
 * The navy "desk": a drop zone while nothing has been added, then one row per file showing where the
 * AI is up to. More files can be dropped or chosen at any time.
 */
export function DocumentDesk({ items, documentCount, onFiles, onRetry, onDismiss, className }: DocumentDeskProps) {
  const [over, setOver] = useState(false)
  const active = items.length > 0 || documentCount > 0
  const working = items.filter((i) => i.phase === "uploading" || i.phase === "reading").length

  const headline =
    working > 0
      ? working === 1
        ? "Reading 1 file"
        : `Reading ${working} files`
      : items.some((i) => i.phase === "failed")
        ? "Some files need another go"
        : "Your documents are in"

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        if (!over) setOver(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        onFiles(Array.from(e.dataTransfer.files))
      }}
      className={cn(
        "relative flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-2xl text-white transition-colors duration-[250ms] [container-type:size]",
        className,
        over ? "bg-brand" : "bg-navy",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-3.5 rounded-[10px] border-2",
          !active && (over ? "border-solid border-white" : "border-dashed border-[#6f8dc0]"),
          active && "hidden",
        )}
      />
      {!active ? (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(6px,1.4vh,16px)] overflow-y-auto px-4 py-3 sm:px-6">
          <div aria-hidden="true" className="relative h-[min(150px,34cqh)] w-full max-w-[320px] shrink-0">
            {FAN.map((f) => (
              <span
                key={f.text}
                className="absolute top-[5%] flex h-[88%] w-[31%] flex-col gap-[6%] overflow-hidden bg-white px-[8%] py-[8%] shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition-transform duration-[400ms] ease-[cubic-bezier(.3,1.4,.5,1)]"
                style={{
                  left: `calc(50% + ${f.x * (over ? 27 : 16)}%)`,
                  transform: `translateX(-50%) translateY(${f.x ? 6 : over ? -6 : 0}%) rotate(${f.x * (over ? 15 : 9)}deg)`,
                }}
              >
                <span className="h-[6%] min-h-1 w-3/5 bg-navy" />
                <span className="max-w-full truncate font-hand text-[clamp(11px,1.6vh,18px)] leading-none font-semibold text-[#3c5a94]">{f.text}</span>
                <span className="h-[4%] min-h-0.5 bg-[#cbd3e0]" />
                <span className="h-[4%] min-h-0.5 w-[84%] bg-[#cbd3e0]" />
                <span className="h-[4%] min-h-0.5 w-[92%] bg-[#cbd3e0]" />
                <span className="h-[4%] min-h-0.5 w-1/2 bg-[#cbd3e0]" />
              </span>
            ))}
          </div>
          <div className="flex shrink-0 flex-col items-center gap-2 text-center">
            <p className="text-[clamp(18px,2.4vh,26px)] leading-[1.2] font-bold tracking-[-0.01em]">
              {over ? "Let go to add them" : "Drop the whole file here"}
            </p>
            <p className="max-w-[36em] text-[clamp(13px,1.5vh,16px)] text-sky-light">
              All at once, in any order, or one big bundle. Each page is read and matched to your list. PDF, JPG, PNG
              or WEBP, up to {MAX_MB} MB a file.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <ChooseFiles variant="onDark" onFiles={onFiles}>
                Choose files
              </ChooseFiles>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden p-3 sm:p-4">
          <div role="status" className="flex shrink-0 flex-wrap items-baseline justify-between gap-x-5">
            <p className="text-[22px] leading-[1.2] font-bold tracking-[-0.01em]">{over ? "Let go to add them" : headline}</p>
            {documentCount > 0 && (
              <span className="text-sky-light">
                {documentCount === 1 ? "1 document" : `${documentCount} documents`} on this matter
              </span>
            )}
          </div>

          {working > 0 && <ScanProgress items={items} />}

          <ul className={cn("m-0 flex min-h-0 flex-1 list-none flex-col gap-2.5 overflow-y-auto p-0", working > 0 && "hidden")}>
            {items.length === 0 && (
              <li className="text-sky-light">Add more files if something is missing. Each one is read and matched to the list.</li>
            )}
            {items.map((i) => (
              <li key={i.key} className="rounded-[10px] bg-white/10 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="shrink-0">
                    {i.phase === "done" ? (
                      <ReadBadge />
                    ) : i.phase === "failed" ? (
                      <ProblemBadge />
                    ) : (
                      <Spinner className="size-[26px]" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{i.name}</span>
                    <span className="block text-sm [overflow-wrap:anywhere] text-sky-light">
                      {i.phase === "failed" ? (i.error ?? i.stage) : i.stage}
                    </span>
                  </span>
                  {(i.phase === "uploading" || i.phase === "reading") && (
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{i.progress}%</span>
                  )}
                  {i.phase === "failed" &&
                    (i.fileId !== undefined ? (
                      <Button variant="ghostOnDark" onClick={() => onRetry(i.key)}>
                        Try again
                      </Button>
                    ) : (
                      <Button variant="ghostOnDark" onClick={() => onDismiss(i.key)}>
                        Dismiss
                      </Button>
                    ))}
                </div>
                {(i.phase === "uploading" || i.phase === "reading") && (
                  <div
                    role="progressbar"
                    aria-label={`Reading ${i.name}`}
                    aria-valuenow={i.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2.5 h-2 overflow-hidden rounded-[2px] bg-navy-line"
                  >
                    <span
                      className="block h-2 bg-[#8FB1E3] transition-[width] duration-500 ease-out"
                      style={{ width: `${i.progress}%` }}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-[10px] border-2 border-dashed border-[#6f8dc0] px-4 py-3">
            <ChooseFiles variant="onDark" onFiles={onFiles}>
              Add more files
            </ChooseFiles>
            <span className="text-sky-light">or drop them anywhere here</span>
          </div>
        </div>
      )}
    </div>
  )
}
