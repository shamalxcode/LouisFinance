const HANDWRITTEN = [
  { label: "Full name of claimant", value: "Elena Grace Moretti", delay: "0.5s" },
  { label: "Date of accident", value: "14/03/2025", delay: "1.3s" },
  { label: "Monthly income", value: "$8,500", delay: "2.1s" },
]

const TYPED = [
  { label: "Claimant", value: "Elena Grace Moretti", delay: "1.1s" },
  { label: "Accident date", value: "14 March 2025", delay: "1.9s" },
  { label: "Income a month", value: "$8,500.00", delay: "2.7s" },
]

/** Animated hero: handwriting on a claim form turning into typed details. */
export function HandwritingDemo() {
  return (
    <div
      role="img"
      aria-label="Handwriting on a claim form being turned into typed details"
      className="hidden flex-wrap items-center gap-y-6 min-[941px]:flex"
    >
      <div className="flex flex-[0_1_330px] -rotate-[2.5deg] flex-col gap-4 bg-white px-7 pt-[26px] pb-[34px] text-ink shadow-[0_24px_50px_rgba(0,0,0,0.35)]">
        {HANDWRITTEN.map((f) => (
          <div key={f.label}>
            <span className="text-xs text-subtle">{f.label}</span>
            <br />
            <span
              className="marker animate-highlight px-1.5 font-hand text-[30px] leading-[34px] font-semibold"
              style={{ animationDelay: f.delay }}
            >
              {f.value}
            </span>
          </div>
        ))}
      </div>
      <dl className="m-0 flex flex-[1_1_220px] flex-col gap-[22px] pl-8">
        {TYPED.map((f) => (
          <div key={f.label} className="animate-typed" style={{ animationDelay: f.delay }}>
            <dt className="text-sm text-sky-pale">{f.label}</dt>
            <dd className="m-0 text-xl font-semibold">{f.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
