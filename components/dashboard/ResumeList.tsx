"use client"

import Link from "next/link"

import { Icon } from "@/components/ui/icon"
import { Skeleton } from "@/components/ui/skeleton"
import { TextLink } from "@/components/ui/text-link"
import { useFetch } from "@/hooks/use-fetch"
import { ROUTES } from "@/lib/routes"

interface ResumeItem {
  name: string
  note: string
  href: string
}

interface ResumeFeed {
  draftCount: number
  items: ResumeItem[]
}

/** "Pick up where you left off": the drafts still waiting, from the database. */
export function ResumeList() {
  const { data, error, loading } = useFetch<ResumeFeed>("/api/dashboard/resume")
  const items = data?.items ?? []
  const draftCount = data?.draftCount ?? 0

  return (
    <section className="flex min-w-0 flex-[1_1_320px] flex-col">
      <h2 className="pb-4">Pick up where you left off</h2>
      {loading && !data && (
        <div aria-busy="true" aria-label="Loading drafts">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-2 border-t border-line py-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="border-t border-line py-4 text-[15px] text-red-700">
          {error}
        </p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="border-y border-line py-4 text-[15px] text-subtle">No drafts are waiting. Start a new matter when you are ready.</p>
      )}
      {items.map((item, i) => (
        <Link
          key={item.href}
          href={item.href}
          className={`group flex items-center gap-4 border-t border-line py-4 text-ink no-underline hover:text-ink ${
            i === items.length - 1 ? "border-b" : ""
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
      {data && (
        <TextLink href={ROUTES.matters} className="pt-4 leading-7">
          {draftCount === 1 ? "See the draft" : `See all ${draftCount} drafts`}
        </TextLink>
      )}
    </section>
  )
}
