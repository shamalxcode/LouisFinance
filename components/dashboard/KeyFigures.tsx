import { KEY_FIGURES } from "@/data/dashboard"

/** Grey band with the four headline numbers. */
export function KeyFigures() {
  return (
    <section className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-x-8 gap-y-6 rounded-[14px] bg-surface px-8 py-[26px]">
      {KEY_FIGURES.map((f) => (
        <div key={f.label}>
          <p className="text-[15px] text-ink-soft">{f.label}</p>
          <p className="text-2xl font-bold tracking-[-0.01em]">{f.value}</p>
          <p className="text-sm text-ink-soft">{f.note}</p>
        </div>
      ))}
    </section>
  )
}
