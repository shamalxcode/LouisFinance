import "server-only"

/**
 * The only file that talks to Gemini. Everything else in `lib/ai/` calls `generateJson`, so switching
 * AI provider later means rewriting just this file.
 */

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models"
const DEFAULT_MODEL = "gemini-2.5-flash"
const MAX_ATTEMPTS = 4

export type GeminiPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }
  | { fileData: { mimeType: string; fileUri: string } }

/** Files handed to Gemini's file service during one piece of work, so they can be deleted afterwards. */
export interface GeminiScope {
  files: string[]
}

export const newScope = (): GeminiScope => ({ files: [] })

export type GeminiUsage = { inputTokens: number; outputTokens: number; ms: number }

export type GeminiResult<T> = { data: T; usage: GeminiUsage; model: string }

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = "GeminiError"
  }
}

export const geminiModel = () => process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL

export const textPart = (text: string): GeminiPart => ({ text })

/** Above this size a file goes through Gemini's file service instead of being sent inside the request. */
const INLINE_LIMIT = 8 * 1024 * 1024
const API = "https://generativelanguage.googleapis.com"

const apiKey = () => {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) throw new GeminiError("The AI is not configured: set GEMINI_API_KEY in .env.local")
  return key
}

async function uploadToFileService(mimeType: string, bytes: Uint8Array | Buffer, scope: GeminiScope): Promise<GeminiPart> {
  const key = apiKey()
  const length = String(bytes.byteLength)

  const start = await fetch(`${API}/upload/v1beta/files`, {
    method: "POST",
    headers: {
      "x-goog-api-key": key,
      "content-type": "application/json",
      "x-goog-upload-protocol": "resumable",
      "x-goog-upload-command": "start",
      "x-goog-upload-header-content-length": length,
      "x-goog-upload-header-content-type": mimeType,
    },
    body: JSON.stringify({ file: { display_name: "document" } }),
  })
  const target = start.headers.get("x-goog-upload-url")
  if (!start.ok || !target) throw new GeminiError(`Could not start a large-file upload (${start.status})`, start.status)

  const sent = await fetch(target, {
    method: "POST",
    headers: { "content-length": length, "x-goog-upload-offset": "0", "x-goog-upload-command": "upload, finalize" },
    body: new Uint8Array(bytes),
  })
  if (!sent.ok) throw new GeminiError(`Large-file upload failed (${sent.status})`, sent.status)
  const { file } = (await sent.json()) as { file?: { name: string; uri: string; state?: string } }
  if (!file?.uri) throw new GeminiError("Large-file upload returned no file")
  scope.files.push(file.name)

  // Big PDFs are processed for a moment before they can be used.
  let state = file.state ?? "ACTIVE"
  for (let i = 0; state === "PROCESSING" && i < 40; i++) {
    await sleep(1500)
    const res = await fetch(`${API}/v1beta/${file.name}`, { headers: { "x-goog-api-key": key } })
    state = ((await res.json().catch(() => ({}))) as { state?: string }).state ?? state
  }
  if (state !== "ACTIVE") throw new GeminiError("The large file could not be prepared for reading")
  return { fileData: { mimeType, fileUri: file.uri } }
}

/**
 * Attaches a document to a request: inside the request when small, through Gemini's file service when
 * large. Large uploads are recorded on `scope` so `cleanupScope` can delete them afterwards.
 */
export async function filePart(mimeType: string, bytes: Uint8Array | Buffer, scope: GeminiScope): Promise<GeminiPart> {
  if (bytes.byteLength <= INLINE_LIMIT) return { inlineData: { mimeType, data: Buffer.from(bytes).toString("base64") } }
  return uploadToFileService(mimeType, bytes, scope)
}

/** Deletes everything uploaded to Gemini's file service for this piece of work (best effort). */
export async function cleanupScope(scope: GeminiScope) {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) return
  await Promise.all(
    scope.files.splice(0).map((name) =>
      fetch(`${API}/v1beta/${name}`, { method: "DELETE", headers: { "x-goog-api-key": key } }).catch(() => undefined),
    ),
  )
}

type Options = {
  /** A system instruction that frames the task. */
  system?: string
  /** A Gemini response schema (OpenAPI subset). Makes the model return exactly this JSON shape. */
  schema?: Record<string, unknown>
  /** Defaults to 0 so the same document gives the same answer. */
  temperature?: number
  signal?: AbortSignal
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Asks Gemini for JSON. Retries rate limits and temporary outages with a growing pause. */
export async function generateJson<T>(parts: GeminiPart[], options: Options = {}): Promise<GeminiResult<T>> {
  const key = process.env.GEMINI_API_KEY?.trim()
  if (!key) throw new GeminiError("The AI is not configured: set GEMINI_API_KEY in .env.local")

  const model = geminiModel()
  const body = {
    ...(options.system ? { systemInstruction: { parts: [{ text: options.system }] } } : {}),
    contents: [{ role: "user", parts }],
    generationConfig: {
      temperature: options.temperature ?? 0,
      responseMimeType: "application/json",
      ...(options.schema ? { responseSchema: options.schema } : {}),
    },
  }

  const started = Date.now()
  let lastError: GeminiError | undefined

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let res: Response
    try {
      res = await fetch(`${ENDPOINT}/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(body),
        signal: options.signal,
      })
    } catch (e) {
      if (options.signal?.aborted) throw e
      lastError = new GeminiError(`Could not reach Gemini: ${(e as Error).message}`)
      await sleep(1000 * attempt)
      continue
    }

    if (res.ok) {
      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[]
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }
        promptFeedback?: { blockReason?: string }
      }
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? ""
      if (!text) {
        const why = json.promptFeedback?.blockReason ?? json.candidates?.[0]?.finishReason ?? "no answer"
        throw new GeminiError(`Gemini returned nothing (${why})`)
      }
      let data: T
      try {
        data = JSON.parse(text) as T
      } catch {
        // A cut-off or malformed answer is worth one more go.
        lastError = new GeminiError("Gemini returned JSON that could not be read")
        continue
      }
      return {
        data,
        model,
        usage: {
          inputTokens: json.usageMetadata?.promptTokenCount ?? 0,
          outputTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
          ms: Date.now() - started,
        },
      }
    }

    // Google's error body never contains the key, but keep the message short anyway.
    const detail = await res
      .json()
      .then((j: { error?: { message?: string } }) => j.error?.message ?? "")
      .catch(() => "")
    lastError = new GeminiError(`Gemini said ${res.status}: ${detail.slice(0, 300)}`, res.status)

    const retryable = res.status === 429 || res.status >= 500
    if (!retryable) throw lastError
    await sleep(1500 * attempt)
  }

  throw lastError ?? new GeminiError("Gemini did not answer")
}
