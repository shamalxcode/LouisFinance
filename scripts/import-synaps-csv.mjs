// Imports the real Synaps requirement data exported from the backend's SQL Server
// (cf_live schema) as CSV files, replacing the placeholder rules from seed.sql.
//
// Put these files (with header row) in supabase/import/ :
//   fin_legal_status.csv                           _id, name, rank, active
//   fin_matter_type.csv                            _id, name, is_bridging, active
//   dms_doctype.csv                                _id, name, type, active
//   fin_legal_status_doctype_required_always.csv   legal_status_id, doctype_id
//   fin_legal_status_doctype_one_required.csv      legal_status_id, doctype_id
//   fin_matter_type_doctype_required_always.csv    matter_type_id, doctype_id
//
//   node --env-file=.env.local scripts/import-synaps-csv.mjs
//
import { existsSync, readFileSync } from "node:fs"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "supabase", "import")
if (!process.env.SUPABASE_DB_URL) { console.error("SUPABASE_DB_URL is missing in .env.local"); process.exit(1) }

function parseCsv(text) {
  text = text.replace(/^\uFEFF/, "")
  const rows = []
  let row = [], field = "", inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ }
      else if (c === '"') inQ = false
      else field += c
    } else if (c === '"') inQ = true
    else if (c === ",") { row.push(field); field = "" }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++
      row.push(field); field = ""
      if (row.some((x) => x !== "")) rows.push(row)
      row = []
    } else field += c
  }
  if (field !== "" || row.length) { row.push(field); if (row.some((x) => x !== "")) rows.push(row) }
  return rows
}
// Exports may or may not carry a header row: if the first cell of the first row is not a number
// it is treated as a header, otherwise the default column order passed in is used.
const read = (name, columns) => {
  const p = join(dir, name)
  if (!existsSync(p)) throw new Error(`Missing ${p}`)
  let rows = parseCsv(readFileSync(p, "utf8"))
  let keys = columns
  if (rows.length && Number.isNaN(Number.parseInt(rows[0][0], 10))) {
    keys = rows[0].map((h) => h.trim().toLowerCase())
    rows = rows.slice(1)
  }
  return rows.map((r) => Object.fromEntries(keys.map((k, i) => {
    const v = (r[i] ?? "").trim()
    return [k, v.toUpperCase() === "NULL" ? "" : v]
  })))
}
const flag = (v) => ["1", "true", "yes", "y"].includes(String(v).toLowerCase())
const n = (v) => Number.parseInt(String(v).replace(/\.0+$/, ""), 10)

const legal = read("fin_legal_status.csv", ["_id", "name", "rank", "active"])
const mtypes = read("fin_matter_type.csv", ["_id", "name", "is_bridging", "active"])
const doctypes = read("dms_doctype.csv", ["_id", "name", "type", "active"])
const always = read("fin_legal_status_doctype_required_always.csv", ["legal_status_id", "doctype_id"])
const oneOf = read("fin_legal_status_doctype_one_required.csv", ["legal_status_id", "doctype_id"])
const mtAlways = read("fin_matter_type_doctype_required_always.csv", ["matter_type_id", "doctype_id"])

const client = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await client.connect()

// Re-key a lookup table to the real Synaps ids. Foreign keys are ON UPDATE CASCADE, so existing
// drafts/matters follow. Rows are first moved out of the way to avoid id collisions mid-update.
// Set-based (a few round trips, not hundreds). `extra` = [{ col, type, vals }].
async function rekey(table, rows, extra) {
  const ids = rows.map((r) => n(r._id))
  const names = rows.map((r) => r.name)
  const cols = extra.map((e) => e.col)
  const unnest = `unnest($1::int[], $2::text[]${extra.map((e, i) => `, $${i + 3}::${e.type}[]`).join("")}) as v(id, name, ${cols.join(", ")})`
  const params = [ids, names, ...extra.map((e) => e.vals)]

  await client.query(`update ${table} set id = id + 10000`)
  // existing rows with the same name take the real id (and cascade to drafts/matters)
  await client.query(
    `update ${table} t set id = v.id, name = v.name, ${cols.map((c) => `${c} = v.${c}`).join(", ")}
     from ${unnest} where lower(t.name) = lower(v.name) and t.id >= 10000`, params)
  // everything else in the export is new
  await client.query(
    `insert into ${table} (id, name, ${cols.join(", ")})
     select v.id, v.name, ${cols.map((c) => `v.${c}`).join(", ")} from ${unnest}
     where not exists (select 1 from ${table} t where t.id = v.id)`, params)
  // Rows not in the export are kept (they may be referenced) but switched off.
  // Parked on negative ids so they can never collide with a real Synaps id.
  await client.query(`update ${table} set is_active = false, id = -(id - 10000) where id >= 10000`)
}

// Bulk insert of rule pairs; pairs pointing at an id that isn't in the lookup are skipped (and counted).
async function insertRules(table, aCol, refTable, rows, aKey) {
  const a = rows.map((r) => n(r[aKey]))
  const b = rows.map((r) => n(r.doctype_id))
  const res = await client.query(
    `insert into ${table} (${aCol}, doctype_id)
     select v.a, v.b from unnest($1::int[], $2::int[]) as v(a, b)
     where exists (select 1 from ${refTable} r where r.id = v.a) and exists (select 1 from synaps_doctype s where s.id = v.b)
     on conflict do nothing`, [a, b])
  return { inserted: res.rowCount, skipped: rows.length - res.rowCount }
}

try {
  await client.query("begin")

  await client.query(`delete from legal_status_doctype_required_always`)
  await client.query(`delete from legal_status_doctype_one_required`)
  await client.query(`delete from matter_type_doctype_required_always`)

  await client.query(
    `insert into synaps_doctype (id, name, type, active)
     select * from unnest($1::int[], $2::text[], $3::text[], $4::boolean[])
     on conflict (id) do update set name = excluded.name, type = excluded.type, active = excluded.active`,
    [doctypes.map((d) => n(d._id)), doctypes.map((d) => d.name), doctypes.map((d) => d.type || null), doctypes.map((d) => flag(d.active))],
  )

  await rekey("legal_status", legal, [
    { col: "rank", type: "int", vals: legal.map((r) => n(r.rank)) },
    { col: "is_active", type: "boolean", vals: legal.map((r) => flag(r.active)) },
  ])
  await rekey("matter_type", mtypes, [
    { col: "is_bridging", type: "boolean", vals: mtypes.map((r) => flag(r.is_bridging)) },
    { col: "is_active", type: "boolean", vals: mtypes.map((r) => flag(r.active)) },
  ])

  const r1 = await insertRules("legal_status_doctype_required_always", "legal_status_id", "legal_status", always, "legal_status_id")
  const r2 = await insertRules("legal_status_doctype_one_required", "legal_status_id", "legal_status", oneOf, "legal_status_id")
  const r3 = await insertRules("matter_type_doctype_required_always", "matter_type_id", "matter_type", mtAlways, "matter_type_id")

  await client.query("commit")
  console.log(`imported: ${legal.length} legal statuses, ${mtypes.length} matter types, ${doctypes.length} doctypes`)
  console.log("rules  (inserted / skipped because the id is unknown):")
  console.table({ legal_status_always: r1, legal_status_one_of: r2, matter_type_always: r3 })
} catch (e) {
  await client.query("rollback")
  console.error("Import failed, nothing was changed:", e.message)
  process.exitCode = 1
} finally {
  await client.end()
}
