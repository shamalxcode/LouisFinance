import "server-only"

import { must } from "@/lib/api/http"
import { db } from "@/lib/supabase/admin"
import type { RequiredDocument } from "@/lib/types"

interface Row {
  synaps_doctype_id: number
  synaps_name: string
  document_type_id: number | null
  match_name: string
  kind: "always" | "one_of"
}

/**
 * The documents a matter needs, decided by its legal status (and matter type) in the database.
 * Same rules as the original backend's AIMatterLookupController.GetDocumentRequirements.
 */
export async function loadRequirements(legalStatusId: number, matterTypeId: number | null): Promise<RequiredDocument[]> {
  const rows = must(
    await db().rpc("get_document_requirements", { p_legal_status_id: legalStatusId, p_matter_type_id: matterTypeId }),
  ) as Row[] | null

  return (rows ?? []).map((r) => ({
    synapsDoctypeId: r.synaps_doctype_id,
    name: r.synaps_name,
    documentTypeId: r.document_type_id,
    matchName: r.match_name,
    kind: r.kind,
  }))
}
