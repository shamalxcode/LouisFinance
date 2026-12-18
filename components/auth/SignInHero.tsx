import { Logo } from "@/components/brand/Logo"
import { HandwritingDemo } from "./HandwritingDemo"

/** Navy brand panel on the left of the sign-in screen. */
export function SignInHero() {
  return (
    <section className="flex min-w-0 flex-[1.15_1_520px] flex-col gap-[clamp(16px,4vh,40px)] overflow-hidden bg-navy px-[clamp(24px,5vw,72px)] py-[clamp(20px,5vh,48px)] text-white">
      <Logo tone="light" className="h-14" />

      <div className="my-auto flex flex-col gap-[clamp(16px,4.5vh,44px)]">
        <div className="flex flex-col gap-4">
          <h1 className="max-w-[13em] text-[clamp(30px,min(4vw,6.5vh),52px)] leading-[1.08]">
            From a paper file to a checked matter
          </h1>
          <p className="max-w-[34em] text-lg text-[#d3dff3]">
            Handwritten forms, scans and reports are read, sorted and lined up against the source page,
            so you only check what needs a person.
          </p>
        </div>
        {/* The sample page is decoration: drop it on very short screens so nothing needs to scroll */}
        <div className="[@media(max-height:620px)]:hidden">
          <HandwritingDemo />
        </div>
      </div>

      <p className="text-sm text-sky-pale">© 2026 Louis Finance. Sample data shown.</p>
    </section>
  )
}
