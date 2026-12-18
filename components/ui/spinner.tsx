import { cn } from "@/lib/utils"

/** Small rotating ring. Pair it with visible text so the state is announced. */
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("spinner", className)} />
}
