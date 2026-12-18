import { createClient, type SupabaseClient } from "@supabase/supabase-js"

let client: SupabaseClient | undefined

/**
 * Browser Supabase client. It only holds the public (anon) key and is used for one thing: sending a
 * file to a one-time upload link the server created. The anon key cannot read or list anything,
 * because the tables and the bucket have no public access.
 */
export function browserSupabase(): SupabaseClient {
  if (client) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error("Uploads are not set up yet (missing Supabase settings).")
  client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
  return client
}

export const UPLOAD_BUCKET = "ai-matters"
