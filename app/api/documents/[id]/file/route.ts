import type { NextRequest } from "next/server"

import { fail, guard, maybe, parseId } from "@/lib/api/http"
import { download, mimeFor, safeName } from "@/lib/storage"
import { db } from "@/lib/supabase/admin"

/**
 * Streams the document file for in-app viewing. Sets a friendly Content-Disposition
 * filename so the browser PDF toolbar shows the document name instead of a storage UUID.
 */
export function GET(_request: NextRequest, ctx: RouteContext<"/api/documents/[id]/file">) {
  return guard(async () => {
    const id = parseId((await ctx.params).id)
    if (id === null) return fail(400, "Invalid document id.")

    const row = maybe(
      await db()
        .from("matter_document")
        .select("file_name, document_path, is_deleted, document_type(name)")
        .eq("id", id)
        .maybeSingle(),
    )
    if (!row || row.is_deleted) return fail(404, "Document not found.")
    if (!row.document_path) return fail(404, "This document's file is missing.")

    const related = row.document_type as { name: string } | { name: string }[] | null
    const typeName = Array.isArray(related) ? related[0]?.name : related?.name
    const original = (row.file_name as string) || "document.pdf"
    const ext = original.includes(".") ? original.slice(original.lastIndexOf(".")) : ".pdf"
    const label = safeName(typeName || original.replace(/\.[^.]+$/, "")) || "document"
    const filename = `${label}${ext.startsWith(".") ? ext : `.${ext}`}`

    const bytes = await download(row.document_path as string)
    const type = mimeFor(original) || "application/pdf"

    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `inline; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "private, max-age=300",
      },
    })
  })
}
