"use client"

import { useEffect, useState } from "react"

import { BreakdownTabs } from "./BreakdownTabs"
import { DashboardSkeleton } from "./DashboardSkeleton"
import { KeyFigures } from "./KeyFigures"
import { MatterStages } from "./MatterStages"
import { ResumeList } from "./ResumeList"

/** How long the placeholder shows. Remove the timer once real data fetching is in. */
const FAKE_LOAD_MS = 1100

export function DashboardView() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), FAKE_LOAD_MS)
    return () => clearTimeout(t)
  }, [])

  if (loading) return <DashboardSkeleton />

  return (
    <>
      <MatterStages />
      <KeyFigures />
      <div className="flex flex-wrap items-start gap-x-[72px] gap-y-11">
        <BreakdownTabs />
        <ResumeList />
      </div>
    </>
  )
}
