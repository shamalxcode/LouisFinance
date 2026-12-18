import "server-only"

/** JSON envelope used by every route handler: { data } on success, { error } on failure. */
export const ok = <T>(data: T, status = 200) => Response.json({ data }, { status })

export const fail = (status: number, error: string) => Response.json({ error }, { status })

/**
 * Wraps a handler so an unexpected error is logged on the server and the caller only ever gets a
 * generic message (never raw database text).
 */
export async function guard(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run()
  } catch (e) {
    // An error we raised on purpose, with a message that is safe to show.
    if (e instanceof HttpError) return fail(e.status, e.message)
    console.error("[api]", e)
    return fail(500, "Something went wrong on our end. Please try again.")
  }
}

/** Throw from anywhere inside a `guard`ed handler to answer with this status and message. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = "HttpError"
  }
}

/** A positive whole number from a URL segment, or null. */
export const parseId = (raw: string) => {
  const n = Number.parseInt(raw, 10)
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Throws the Supabase error (if any) so `guard` logs it. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

// `data` is typed as the whole union Supabase returns (row or null), hence `T` rather than `T | null`.
type Res<T> = { data: T; error: { message: string } | null }

/** A query that must return exactly one row (`.single()`): throws on error or when nothing came back. */
export function one<T>(res: Res<T>): NonNullable<T> {
  if (res.error) throw new Error(res.error.message)
  if (res.data === null || res.data === undefined) throw new Error("Expected a row but found none")
  return res.data as NonNullable<T>
}

/** A query that may return no row (`.maybeSingle()`): throws on error, otherwise the row or null. */
export function maybe<T>(res: Res<T>): NonNullable<T> | null {
  if (res.error) throw new Error(res.error.message)
  return (res.data ?? null) as NonNullable<T> | null
}

export const toInt = (v: string | null | undefined) => {
  if (v === null || v === undefined || v === "") return null
  const n = Number.parseInt(v, 10)
  return Number.isFinite(n) ? n : null
}
