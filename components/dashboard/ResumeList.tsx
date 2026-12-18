import Link from "next/link"
import { Icon } from "@/components/ui/icon"
import { TextLink } from "@/components/ui/text-link"
import { DRAFT_COUNT, RESUME_ITEMS } from "@/data/dashboard"
import { ROUTES } from "@/lib/routes"

/** "Pick up where you left off": drafts the user can continue. */
export function ResumeList() {
  return (
    <section className="flex min-w-0 flex-[1_1_320px] flex-col">
      <h2 className="pb-4">Pick up where you left off</h2>
      {RESUME_ITEMS.map((item, i) => (
        <Link
          key={item.name}
          href={item.href}
          className={`group flex items-center gap-4 border-t border-line py-4 text-ink no-underline hover:text-ink ${
            i === RESUME_ITEMS.length - 1 ? "border-b" : ""
          }`}
        >
          <span className="min-w-0 flex-1">
            <b className="font-semibold group-hover:underline">{item.name}</b>
            <span className="block text-[15px] text-subtle">{item.note}</span>
          </span>
          <span className="text-subtle">
            <Icon name="chevronRight" />
          </span>
        </Link>
      ))}
      <TextLink href={ROUTES.matters} className="pt-4 leading-7">
        See all {DRAFT_COUNT} drafts
      </TextLink>
    </section>
  )
}
