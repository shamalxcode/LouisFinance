import type { NextRequest } from "next/server"

import { fail, guard, maybe, ok } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import type { ReadJob } from "@/lib/types"

/** Progress of one file being read. The full error text stays in the database and server log. */
export function GET(_request: NextRequest, ctx: RouteContext<"/api/jobs/[id]">) {
  return guard(async () => {
    const { id } = await ctx.params
    if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(400, "Invalid job id.")

    const row = maybe(await db().from("ai_job").select("id, status, progress, result, error").eq("id", id).maybeSingle())
    if (!row) return fail(404, "Job not found.")

    const job: ReadJob = {
      id: row.id as string,
      status: row.status as ReadJob["status"],
      progress: row.progress as number,
      stage: ((row.result as { stage?: string } | null)?.stage ?? "") as string,
      error: row.status === "failed" ? "We could not read this file. Try again, or add a clearer copy." : null,
    }
    return ok(job)
  })
}
