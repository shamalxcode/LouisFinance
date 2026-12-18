/** Browser-side helper for the app's own /api routes. Throws an Error with a readable message. */
export async function api<T>(url: string, init?: Omit<RequestInit, "body"> & { body?: unknown }): Promise<T> {
  const { body, headers, ...rest } = init ?? {}
  let res: Response
  try {
    res = await fetch(url, {
      cache: "no-store",
      ...rest,
      headers: body === undefined ? headers : { "Content-Type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error("Could not reach the server. Check your connection and try again.")
  }
  const json = (await res.json().catch(() => null)) as { data?: T; error?: string } | null
  if (!res.ok || !json || json.error) throw new Error(json?.error ?? `Request failed (${res.status}).`)
  return json.data as T
}
