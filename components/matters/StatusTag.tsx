import { STATUS_BADGE, type MatterStatus } from "@/data/matters"

/** Coloured status pill. */
export function StatusTag({ status }: { status: MatterStatus }) {
  const tone = STATUS_BADGE[status] ?? STATUS_BADGE.Draft
  return (
    <span
      className="inline-flex items-center rounded-full px-3 py-1 text-[13px] font-semibold whitespace-nowrap"
      style={{ backgroundColor: tone.bg, color: tone.fg }}
    >
      {status}
    </span>
  )
}
