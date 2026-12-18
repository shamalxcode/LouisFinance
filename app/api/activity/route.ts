import { guard, ok } from "@/lib/api/http"
import { loadActivity } from "@/lib/db/activity"

/** The live audit log and the header bell. Nothing here is cached. */
export function GET() {
  return guard(async () => {
    const res = ok(await loadActivity())
    res.headers.set("Cache-Control", "no-store")
    return res
  })
}
