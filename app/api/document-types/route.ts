import { guard, must, ok } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import type { DocumentTypeOption } from "@/lib/types"

/** The document types the reader knows, for "this is actually a ..." corrections. "Other" is left out. */
export function GET() {
  return guard(async () => {
    const rows = must(await db().from("document_type").select("id, name").eq("is_active", true).neq("name", "Other").order("name"))
    return ok((rows ?? []) as DocumentTypeOption[])
  })
}
