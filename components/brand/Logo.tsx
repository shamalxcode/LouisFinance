import { useId } from "react"

import { cn } from "@/lib/utils"

interface LogoProps {
  /**
   * `dark` = navy wordmark for light backgrounds,
   * `light` = white wordmark for navy backgrounds.
   */
  tone?: "dark" | "light"
  className?: string
}

/** Louis Finance lockup: an L monogram and the site wordmark. */
export function Logo({ tone = "dark", className }: LogoProps) {
  const ink = tone === "light" ? "#ffffff" : "#12294d"
  const sub = tone === "light" ? "#d5e2f6" : "#1f56c0"
  const gid = `louis-${useId().replace(/:/g, "")}`

  return (
    <span role="img" aria-label="Louis Finance" className={cn("inline-flex h-12 items-center gap-2.5", className)}>
      <svg viewBox="0 0 48 48" className="h-full w-auto shrink-0" aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="8" y1="4" x2="40" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#6ec4f7" />
            <stop offset="0.42" stopColor="#2b74d6" />
            <stop offset="1" stopColor="#12356e" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="22" fill={`url(#${gid})`} />
        <circle cx="24" cy="24" r="17.5" fill="none" stroke="rgba(255,255,255,0.38)" strokeWidth="1.25" />
        <path
          fill="#ffffff"
          d="M15.6 13.2h7.4v2.35h-4.85V30.2h11.35v2.55H15.6V13.2z"
        />
      </svg>
      <span className="flex flex-col items-stretch justify-center leading-none">
        <span className="font-sans text-[28px] leading-none font-bold tracking-[-0.02em]" style={{ color: ink }}>
          Louis
        </span>
        <span
          className="mt-[5px] text-center text-[11px] leading-none font-semibold tracking-[0.34em]"
          style={{ color: sub }}
        >
          FINANCE
        </span>
      </span>
    </span>
  )
}
