import "server-only"

import { PDFDocument } from "pdf-lib"

/** How many pages a PDF has. Throws for a file that is not a readable PDF. */
export async function countPages(bytes: Uint8Array): Promise<number> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
  return doc.getPageCount()
}

/** A new PDF made of the given pages (1-based, in the order given). */
export async function extractPages(bytes: Uint8Array, pages: number[]): Promise<Uint8Array> {
  const source = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false })
  const out = await PDFDocument.create()
  const copied = await out.copyPages(
    source,
    pages.map((p) => p - 1),
  )
  copied.forEach((page) => out.addPage(page))
  return out.save()
}
