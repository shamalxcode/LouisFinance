import { fail, guard, must, ok } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import type { Lookups, Option } from "@/lib/types"

/** Dropdown options for the "new matter" wizard: active matter types, legal statuses and products. */
export function GET() {
  return guard(async () => {
    const [types, statuses, products] = await Promise.all([
      db().from("matter_type").select("id, name").eq("is_active", true).order("name"),
      db().from("legal_status").select("id, name").eq("is_active", true).order("rank").order("name"),
      db().from("product").select("id, name").eq("is_active", true).order("id"),
    ])
    const list = (r: typeof types): Option[] => must(r) ?? []
    const body: Lookups = { matterTypes: list(types), legalStatuses: list(statuses), products: list(products) }
    if (!body.legalStatuses.length) return fail(503, "The legal status list is empty. Run `npm run db:apply`.")
    return ok(body)
  })
}
