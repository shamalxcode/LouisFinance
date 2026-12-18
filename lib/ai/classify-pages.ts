import "server-only"

import { CONFIDENCE_THRESHOLD, toConfidencePct } from "@/lib/ai/confidence"
import { filePart, generateJson, textPart, type GeminiScope, type GeminiUsage } from "@/lib/ai/gemini"
import { extractPages } from "@/lib/ai/pdf"
import { OTHER, type DocType } from "@/lib/ai/vocabulary"

export interface PageGuess {
  /** 1-based page number in the uploaded file. */
  page: number
  /** Document type name, or OTHER. */
  type: string
  /** 0–100, same scale as the PWA. */
  confidence: number
}

/** Pages sent to Gemini per request. Keeps each request small enough to stay under the size limit. */
const CHUNK = 40

const SYSTEM =
  "You sort pages of South African legal and finance documents (Road Accident Fund and related " +
  "litigation matters). You are given a file; decide, page by page, which document type each page belongs to. " +
  "Use ONLY the document types you are offered. Read the page text, headings, stamps and layout. " +
  "A page that continues a document (for example the second page of an affidavit with no heading) belongs to " +
  'the same type as the page before it. If a page fits none of the types, answer "Other". ' +
  "Never invent a type. Pages may be scans or phone photos.\n\n" +
  "CONFIDENCE RULES (0–100):\n" +
  "- 90–100: very clear match with multiple strong indicators\n" +
  "- 85–89: strong match, a few ambiguous signals\n" +
  "- 50–84: weak signals — must return \"Other\" as the type\n" +
  "- below 50: uncertain — must return \"Other\" as the type\n" +
  `IMPORTANT: If confidence is below ${CONFIDENCE_THRESHOLD}, set the type to "Other".`

function vocabulary(types: DocType[]) {
  return types
    .filter((t) => t.name !== OTHER)
    .map((t) => `- ${t.name}${t.description ? `: ${t.description}` : ""}`)
    .join("\n")
}

/**
 * Stage 1 of the AI: classify every page. Large PDFs are sent in chunks of pages.
 * `pageCount` is 1 for an image.
 * Confidence is 0–100; below 85 the type is forced to Other (PWA Unknown rule).
 */
export async function classifyPages(
  bytes: Uint8Array,
  mime: string,
  pageCount: number,
  types: DocType[],
  scope: GeminiScope,
  onProgress?: (done: number) => void,
): Promise<{ pages: PageGuess[]; usage: GeminiUsage }> {
  const names = types.map((t) => t.name).filter((n) => n !== OTHER)
  const usage: GeminiUsage = { inputTokens: 0, outputTokens: 0, ms: 0 }
  const pages: PageGuess[] = []

  const isPdf = mime === "application/pdf"
  const starts = isPdf ? Array.from({ length: Math.ceil(pageCount / CHUNK) }, (_, i) => i * CHUNK + 1) : [1]

  for (const start of starts) {
    const end = isPdf ? Math.min(start + CHUNK - 1, pageCount) : 1
    const numbers = Array.from({ length: end - start + 1 }, (_, i) => start + i)
    const chunk = isPdf && numbers.length < pageCount ? await extractPages(bytes, numbers) : bytes

    const { data, usage: u } = await generateJson<{ pages: { page: number; documentType: string; confidence: number }[] }>(
      [
        await filePart(mime, chunk, scope),
        textPart(
          `This file has ${numbers.length} page(s), numbered 1 to ${numbers.length}.\n\n` +
            `Document types you may use:\n${vocabulary(types)}\n\n` +
            `Return one entry for EVERY page, in order. "confidence" is between 0 and 100.`,
        ),
      ],
      {
        system: SYSTEM,
        schema: {
          type: "OBJECT",
          properties: {
            pages: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  page: { type: "INTEGER" },
                  documentType: { type: "STRING", enum: [...names, OTHER] },
                  confidence: { type: "NUMBER" },
                },
                required: ["page", "documentType", "confidence"],
              },
            },
          },
          required: ["pages"],
        },
      },
    )

    usage.inputTokens += u.inputTokens
    usage.outputTokens += u.outputTokens
    usage.ms += u.ms

    // Trust the order, not the model's numbering: fill gaps with "Other" so every page has an answer.
    const byPage = new Map(data.pages.map((p) => [p.page, p]))
    numbers.forEach((n, i) => {
      const guess = byPage.get(i + 1)
      const confidence = toConfidencePct(guess?.confidence)
      const rawType = guess?.documentType ?? OTHER
      // PWA: conf < 85 → Unknown. We map that to Other.
      const type = confidence < CONFIDENCE_THRESHOLD ? OTHER : rawType
      pages.push({ page: n, type, confidence })
    })
    onProgress?.(end)
  }

  return { pages, usage }
}
