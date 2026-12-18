import "server-only"

import { db } from "@/lib/supabase/admin"

/** Private bucket created by the first migration. Files are only reachable through signed links. */
export const BUCKET = "ai-matters"

const store = () => db().storage.from(BUCKET)

/** Keeps a file name safe inside a storage path. */
export const safeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .replace(/\s+/g, "_")
    .slice(-120) || "file"

export const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  heif: "image/heif",
  tif: "image/tiff",
  tiff: "image/tiff",
}

export const mimeFor = (fileName: string, declared?: string) => {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? ""
  return MIME_BY_EXT[ext] ?? (declared && declared !== "application/octet-stream" ? declared : "")
}

/** Gemini reads PDFs and these image types. Anything else is rejected before upload. */
export const READABLE_MIME = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"])

export async function createUploadTarget(path: string) {
  const { data, error } = await store().createSignedUploadUrl(path)
  if (error || !data) throw new Error(error?.message ?? "Could not create an upload link")
  return { path: data.path, token: data.token }
}

export async function download(path: string): Promise<Buffer> {
  const { data, error } = await store().download(path)
  if (error || !data) throw new Error(`Could not read ${path}: ${error?.message ?? "no data"}`)
  return Buffer.from(await data.arrayBuffer())
}

export async function upload(path: string, bytes: Uint8Array | Buffer, contentType: string) {
  const { error } = await store().upload(path, bytes, { contentType, upsert: true })
  if (error) throw new Error(`Could not save ${path}: ${error.message}`)
}

/** A short-lived link the browser can open or embed. */
export async function signedUrl(path: string, seconds = 3600): Promise<string | null> {
  const { data, error } = await store().createSignedUrl(path, seconds)
  return error || !data ? null : data.signedUrl
}

export async function remove(paths: string[]) {
  if (paths.length) await store().remove(paths)
}
