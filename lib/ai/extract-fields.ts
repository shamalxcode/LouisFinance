import "server-only"

import { toConfidencePct } from "@/lib/ai/confidence"
import { filePart, generateJson, textPart, type GeminiScope, type GeminiUsage } from "@/lib/ai/gemini"
import { OTHER, type DocType } from "@/lib/ai/vocabulary"

export interface ExtractedField {
  label: string
  value: string | null
  /** 0–100, same scale as the PWA. */
  confidence: number
  /** 1-based page within the document this value was read from. */
  page: number | null
}

export interface Extraction {
  fields: ExtractedField[]
  /** Person the document is about, as written on it. Only the ID Document may set the matter's client. */
  personName: string | null
  idNumber: string | null
  usage: GeminiUsage
}

const SYSTEM =
  "You read South African legal and finance documents (scans and phone photos, sometimes handwritten) and " +
  "copy out specific fields exactly as they are written. Never guess: if a value is not on the document " +
  "return null for it. Keep dates, amounts and reference numbers exactly as printed.\n\n" +
  "Confidence is on a 0–100 scale and reflects how legible and unambiguous the value is:\n" +
  "- 90–100: clear print, unambiguous\n" +
  "- 85–89: readable with minor doubt\n" +
  "- 70–84: partially unclear — still return the best reading\n" +
  "- below 70: hard to read or ambiguous\n" +
  "- 0: value missing or unreadable (use null for value)"

/** Stage 3: read the fields listed for this document type. `bytes` holds only this document's pages. */
export async function extractFields(
  bytes: Uint8Array,
  mime: string,
  type: DocType | undefined,
  scope: GeminiScope,
): Promise<Extraction> {
  const labels = type && type.name !== OTHER ? type.fields : []
  const wanted = labels.length
    ? `Return these fields, one entry each, using exactly these labels:\n${labels.map((l) => `- ${l}`).join("\n")}`
    : "This type has no fixed field list. Return the 3 to 6 most useful facts (parties, dates, reference numbers, amounts) with short labels."

  const { data, usage } = await generateJson<{
    fields: { label: string; value: string | null; confidence: number; page: number | null }[]
    personName: string | null
    idNumber: string | null
  }>(
    [
      await filePart(mime, bytes, scope),
      textPart(
        `Document type: ${type?.name ?? OTHER}.\n` +
          (type?.description ? `About it: ${type.description}\n` : "") +
          (type?.guidance ? `Guidance: ${type.guidance}\n` : "") +
          `\n${wanted}\n\n` +
          `Also return "personName" (the claimant or person this document is about, exactly as written) and ` +
          `"idNumber" (their South African ID number, if shown), or null when absent.\n` +
          `Each field's "confidence" must be between 0 and 100.`,
      ),
    ],
    {
      system: SYSTEM,
      schema: {
        type: "OBJECT",
        properties: {
          fields: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                label: labels.length ? { type: "STRING", enum: labels } : { type: "STRING" },
                value: { type: "STRING", nullable: true },
                confidence: { type: "NUMBER" },
                page: { type: "INTEGER", nullable: true },
              },
              required: ["label", "value", "confidence"],
            },
          },
          personName: { type: "STRING", nullable: true },
          idNumber: { type: "STRING", nullable: true },
        },
        required: ["fields"],
      },
    },
  )

  // Always return every listed label, in the listed order, so the review screen has a stable shape.
  const byLabel = new Map(data.fields.map((f) => [f.label, f]))
  const fields: ExtractedField[] = labels.length
    ? labels.map((label) => {
        const f = byLabel.get(label)
        return {
          label,
          value: f?.value?.trim() || null,
          confidence: toConfidencePct(f?.confidence),
          page: f?.page ?? null,
        }
      })
    : data.fields.map((f) => ({
        label: f.label,
        value: f.value?.trim() || null,
        confidence: toConfidencePct(f.confidence),
        page: f.page ?? null,
      }))

  return { fields, personName: data.personName?.trim() || null, idNumber: data.idNumber?.trim() || null, usage }
}
