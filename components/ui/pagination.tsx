import { cn } from "@/lib/utils"
import { Icon } from "./icon"

const square =
  "grid size-11 cursor-pointer place-items-center rounded-[10px] border-0 bg-transparent font-semibold hover:bg-[#e9eef7] disabled:cursor-default disabled:bg-transparent disabled:text-[#a3acba]"

interface PaginationProps {
  /** Zero-based current page. */
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}

/** Previous / numbered pages / next. */
export function Pagination({ page, pageCount, onPageChange }: PaginationProps) {
  return (
    <div className="flex gap-1">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
        className={square}
      >
        <Icon name="chevronLeft" />
      </button>
      {Array.from({ length: pageCount }, (_, i) => (
        <button
          key={i}
          type="button"
          aria-current={i === page ? "page" : undefined}
          onClick={() => onPageChange(i)}
          className={cn(square, i === page && "bg-navy text-white hover:bg-navy")}
        >
          {i + 1}
        </button>
      ))}
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pageCount - 1}
        onClick={() => onPageChange(page + 1)}
        className={square}
      >
        <Icon name="chevronRight" />
      </button>
    </div>
  )
}

/** Square icon button used for the drawer close button (same look as a page button). */
export const iconSquareClass = square
