import { cn } from "@/lib/utils"

interface RadioCardProps {
  name: string
  title: string
  description?: string
  checked: boolean
  onChange: () => void
}

/** Large selectable card for a single-choice question. */
export function RadioCard({ name, title, description, checked, onChange }: RadioCardProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3.5 rounded-[10px] border px-[18px] py-[15px] transition-[background,border-color] duration-200",
        checked
          ? "border-brand bg-brand-wash shadow-[inset_0_0_0_1px_#1F56C0]"
          : "border-control bg-white hover:border-navy"
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-0.5 size-5 flex-none accent-brand"
      />
      <span>
        <span className="block font-semibold">{title}</span>
        {description && <span className="text-[15px] text-subtle">{description}</span>}
      </span>
    </label>
  )
}
