import { Skeleton } from "@/components/ui/skeleton"

/** Stands in for the stages, figures and charts while the dashboard loads. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading your dashboard" className="flex flex-col gap-12">
      <div className="flex flex-col gap-[18px]">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-56" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-28 rounded-full" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
        </div>
        <div className="flex gap-1 overflow-hidden rounded-[10px]">
          <Skeleton className="h-[72px] flex-[3]" />
          <Skeleton className="h-[72px] flex-[5]" />
          <Skeleton className="h-[72px] flex-[1]" />
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-x-8 gap-y-6 rounded-[14px] bg-surface px-8 py-7">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-x-[72px] gap-y-11">
        <section className="flex min-w-0 flex-[1.7_1_480px] flex-col gap-5">
          <Skeleton className="h-6 w-36" />
          <div className="flex gap-6 border-b border-line pb-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-16" />
          </div>
          {[88, 64, 42, 28, 18].map((width) => (
            <div key={width} className="flex items-center gap-4">
              <Skeleton className="h-4 w-28 shrink-0" />
              <Skeleton className="h-3" style={{ width: `${width}%` }} />
            </div>
          ))}
        </section>
        <section className="flex min-w-0 flex-[1_1_320px] flex-col">
          <Skeleton className="mb-4 h-6 w-52" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex flex-col gap-2 border-t border-line py-4">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
