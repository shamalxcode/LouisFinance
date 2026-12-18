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
        "relative flex h-full min-h-0 flex-col overflow-hidden rounded-2xl text-white transition-colors duration-[250ms] [container-type:inline-size]",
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
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-8 py-6">
          <div aria-hidden="true" className="relative h-[150px] w-full max-w-[320px] shrink-0">
            {FAN.map((f) => (
              <span
                key={f.text}
                className="absolute top-2 left-1/2 flex h-[132px] w-[100px] -translate-x-1/2 flex-col gap-2 bg-white px-3 py-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.3)] transition-transform duration-[400ms] ease-[cubic-bezier(.3,1.4,.5,1)]"
                style={{
                  transform: `translateX(calc(-50% + ${f.x * (over ? 88 : 52)}px)) translateY(${f.x ? 8 : over ? -8 : 0}px) rotate(${f.x * (over ? 15 : 9)}deg)`,
                }}
              >
                <span className="h-1.5 w-3/5 bg-navy" />
                <span className="font-hand text-[18px] leading-5 font-semibold text-[#3c5a94]">{f.text}</span>
                <span className="h-1 bg-[#cbd3e0]" />
                <span className="h-1 w-[84%] bg-[#cbd3e0]" />
                <span className="h-1 w-[92%] bg-[#cbd3e0]" />
                <span className="h-1 w-1/2 bg-[#cbd3e0]" />
              </span>
            ))}
          </div>
          <div className="flex flex-col items-center gap-3 text-center">
            <p className="text-[26px] leading-[1.2] font-bold tracking-[-0.01em]">
              {over ? "Let go to add them" : "Drop the whole file here"}
            </p>
            <p className="max-w-[36em] text-sky-light">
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
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-6">
          <div role="status" className="flex flex-wrap items-baseline justify-between gap-x-5">
            <p className="text-[22px] leading-[1.2] font-bold tracking-[-0.01em]">{over ? "Let go to add them" : headline}</p>
            {documentCount > 0 && (
              <span className="text-sky-light">
                {documentCount === 1 ? "1 document" : `${documentCount} documents`} on this matter
              </span>
            )}
          </div>

          <ul className="m-0 flex min-h-0 flex-1 list-none flex-col gap-2.5 overflow-y-auto p-0">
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

          <div className="flex flex-wrap items-center gap-3 rounded-[10px] border-2 border-dashed border-[#6f8dc0] px-4 py-3">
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
