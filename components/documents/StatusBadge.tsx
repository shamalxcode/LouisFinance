import { Icon } from "@/components/ui/icon"
import { cn } from "@/lib/utils"

interface StatusBadgeProps {
  /** Large badges sit on the document sheets, small ones in the checklist. */
  size?: "sm" | "lg"
  className?: string
}

/** Green tick: the document was read. */
export function ReadBadge({ size = "sm", className }: StatusBadgeProps) {
  const large = size === "lg"
  return (
    <span
      className={cn(
        "grid animate-pop place-items-center rounded-full bg-success text-white",
        large ? "size-10" : "size-[26px]",
        className
      )}
    >
      <Icon name="check" size={large ? 24 : 17} />
    </span>
  )
}

/** Yellow alert: something needs a person's attention. */
export function ProblemBadge({ size = "sm", className }: StatusBadgeProps) {
  const large = size === "lg"
  return (
    <span
      className={cn(
        "grid animate-pop place-items-center rounded-full bg-highlight text-ink",
        large ? "size-10" : "size-[26px]",
        className
      )}
    >
      <Icon name="alert" size={large ? 24 : 17} />
    </span>
  )
}

/** Empty ring: nothing added yet. */
export function EmptyBadge() {
  return <span className="block size-[26px] rounded-full border-2 border-[#a3aebf]" />
}
