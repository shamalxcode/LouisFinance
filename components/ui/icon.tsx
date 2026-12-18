import * as React from "react"

/**
 * The icon set from the approved design (24x24 grid, 1.8 stroke, round caps).
 * Use <Icon name="check" /> everywhere instead of an icon library so every screen
 * draws exactly the same shapes as the design.
 */
const ICONS = {
  bell: (
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 8H4c0-1 2-2 2-8" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-5 4-7 8-7s7 2 8 7" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  zoom: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5M8.5 11h5M11 8.5v5" />
    </>
  ),
  sort: <path d="M8 10l4-4 4 4M8 14l4 4 4-4" />,
  chevronRight: <path d="M10 6l6 6-6 6" />,
  chevronLeft: <path d="M14 6l-6 6 6 6" />,
  file: (
    <>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </>
  ),
  send: <path d="M4 12l16-8-5 16-3-7z" />,
  alert: (
    <>
      <path d="M12 8v5M12 16.5v.5" />
      <circle cx="12" cy="12" r="9" />
    </>
  ),
  upload: <path d="M12 16V5M7 10l5-5 5 5M5 19h14" />,
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V4h6v3M3 12h18" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
} as const

export type IconName = keyof typeof ICONS

interface IconProps extends Omit<React.ComponentProps<"svg">, "name"> {
  name: IconName
  size?: number
}

export function Icon({ name, size = 20, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      // Inline (not Tailwind's default block) so an icon sits on the text baseline like in the design
      style={{ display: "inline", verticalAlign: "baseline", flex: "none" }}
      {...props}
    >
      {ICONS[name]}
    </svg>
  )
}
