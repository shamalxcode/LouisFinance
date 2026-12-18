import * as React from "react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type Variant = "default" | "primary" | "onDark" | "ghostOnDark"
type Size = "sm" | "md" | "lg"

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-[10px] border font-semibold no-underline active:translate-y-px disabled:translate-y-0 disabled:cursor-not-allowed disabled:border-[#e9ecf1] disabled:bg-[#e9ecf1] disabled:text-[#5f6b80]"

const variants: Record<Variant, string> = {
  default: "border-control bg-white text-ink hover:border-navy hover:text-ink",
  primary: "border-brand bg-brand text-white hover:bg-brand-dark hover:text-white",
  onDark: "border-white bg-white text-ink hover:border-white hover:text-ink",
  ghostOnDark: "border-sky bg-transparent text-white hover:border-white hover:text-white",
}

/** Every action button uses the medium size. */
const medium = "h-10 min-h-10 gap-2 px-4 text-[15px] leading-none"
const sizes: Record<Size, string> = {
  sm: medium,
  md: medium,
  lg: medium,
}

interface StyleOptions {
  variant?: Variant
  size?: Size
  className?: string
}

/** Class names for anything that should look like a button (links included). */
export function buttonStyles({ variant = "default", size = "md", className }: StyleOptions = {}) {
  return cn(base, variants[variant], sizes[size], className)
}

type ButtonProps = React.ComponentProps<"button"> & Omit<StyleOptions, "className"> & { className?: string }

/** A real <button>. For navigation use <ButtonLink>. */
export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonStyles({ variant, size, className })} {...props} />
}

type ButtonLinkProps = Omit<React.ComponentProps<typeof Link>, "className"> & Omit<StyleOptions, "className"> & { className?: string }

/** A Next.js <Link> that looks like a button. */
export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonStyles({ variant, size, className })} {...props} />
}
