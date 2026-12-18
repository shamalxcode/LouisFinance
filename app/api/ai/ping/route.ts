import { fail, ok } from "@/lib/api/http"
import { GeminiError, generateJson, geminiModel } from "@/lib/ai/gemini"

/** Development check that the Gemini key works. Reports success or Google's reason; never the key. */
export async function GET() {
  if (process.env.NODE_ENV === "production") return fail(404, "Not found")
  try {
    const { data, usage, model } = await generateJson<{ reply: string }>(
      [{ text: 'Reply with JSON: {"reply":"ok"}' }],
      { schema: { type: "OBJECT", properties: { reply: { type: "STRING" } }, required: ["reply"] } },
    )
    return ok({ working: true, model, reply: data.reply, ms: usage.ms })
  } catch (e) {
    const status = e instanceof GeminiError ? e.status : undefined
    return ok({ working: false, model: geminiModel(), status, message: (e as Error).message })
  }
}
