import type { NextRequest } from "next/server"

import { fail, guard, ok, toInt } from "@/lib/api/http"
import { loadRequirements } from "@/lib/db/requirements"

/** The documents a matter needs, decided by its Legal Status (and Matter Type) in the database. */
export function GET(request: NextRequest) {
  return guard(async () => {
    const params = request.nextUrl.searchParams
    const legalStatusId = toInt(params.get("legalStatusId"))
    if (legalStatusId === null) return fail(400, "legalStatusId is required.")
    return ok(await loadRequirements(legalStatusId, toInt(params.get("matterTypeId"))))
  })
}
