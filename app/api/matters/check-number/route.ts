import type { NextRequest } from "next/server"

import { guard, ok, toInt } from "@/lib/api/http"
import { isMatterNumberTaken } from "@/lib/db/drafts"

/** Live "is this matter number already in use?" check for the wizard. */
export function GET(request: NextRequest) {
  return guard(async () => {
    const params = request.nextUrl.searchParams
    const taken = await isMatterNumberTaken(params.get("number") ?? "", toInt(params.get("draft")))
    return ok({ taken })
  })
}
