// Applies supabase/migrations/*.sql (once each) and then supabase/seed.sql (idempotent) to the
// database in SUPABASE_DB_URL.
//
//   node --env-file=.env.local scripts/db-apply.mjs
//
import { readdirSync, readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const url = process.env.SUPABASE_DB_URL
if (!url) {
  console.error("SUPABASE_DB_URL is missing in .env.local (Supabase > Project Settings > Database > Connection string).")
  process.exit(1)
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()

try {
  await client.query(`create table if not exists _applied_migrations (name text primary key, applied_at timestamptz not null default now())`)
  const dir = join(root, "supabase", "migrations")
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()
  const done = new Set((await client.query("select name from _applied_migrations")).rows.map((r) => r.name))

  for (const f of files) {
    if (done.has(f)) { console.log(`skip   ${f}`); continue }
    console.log(`apply  ${f}`)
    await client.query("begin")
    try {
      await client.query(readFileSync(join(dir, f), "utf8"))
      await client.query("insert into _applied_migrations (name) values ($1)", [f])
      await client.query("commit")
    } catch (e) {
      await client.query("rollback")
      throw e
    }
  }

  console.log("seed   supabase/seed.sql")
  await client.query(readFileSync(join(root, "supabase", "seed.sql"), "utf8"))

  const counts = await client.query(`
    select (select count(*) from legal_status) legal_statuses,
           (select count(*) from matter_type) matter_types,
           (select count(*) from document_type) document_types,
           (select count(*) from synaps_doctype) synaps_doctypes,
           (select count(*) from legal_status_doctype_required_always) always_rules`)
  console.table(counts.rows)
} finally {
  await client.end()
}
