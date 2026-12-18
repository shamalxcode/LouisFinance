import "server-only"

import { must } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"

/** A document type the AI can recognise. Everything here comes from the database, not the code. */
export interface DocType {
  id: number
  name: string
  description: string
  fields: string[]
  guidance: string
}

/** The catch-all type. Pages the AI cannot place are filed under it. */
export const OTHER = "Other"

export async function loadDocTypes(): Promise<DocType[]> {
  const rows = must(
    await db()
      .from("document_type")
      .select("id, name, ai_description, field_list, extraction_guidance")
      .eq("is_active", true)
      .order("id"),
  )
  return (rows ?? []).map((r) => ({
    id: r.id as number,
    name: r.name as string,
    description: (r.ai_description as string | null) ?? "",
    fields: (r.field_list as string[] | null) ?? [],
    guidance: (r.extraction_guidance as string | null) ?? "",
  }))
}
