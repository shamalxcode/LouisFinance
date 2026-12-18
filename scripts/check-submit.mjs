import pg from "pg"
import { createClient } from "@supabase/supabase-js"

// Mirror the app's checklist rules for draft 11 / matter Test-555.
const draftId = Number(process.argv[2] || 11)
const c = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await c.connect()

const matter = (
  await c.query(
    `select m.id, m.matter_number, m.status, m.legal_status_id, m.matter_type_id, m.origin_draft_id
     from matter m where m.origin_draft_id = $1`,
    [draftId],
  )
).rows[0]

if (!matter) {
  console.log("No matter for draft", draftId)
  await c.end()
  process.exit(0)
}

const reqs = (
  await c.query(`select * from get_document_requirements($1, $2)`, [matter.legal_status_id, matter.matter_type_id])
).rows

const docs = (
  await c.query(
    `select md.id, md.file_name, md.confirmed, md.status, md.document_type_id, md.synaps_doctype_id, dt.name as type_name
     from matter_document md
     left join document_type dt on dt.id = md.document_type_id
     where md.matter_id = $1 and not md.is_deleted
     order by md.id`,
    [matter.id],
  )
).rows

console.log("Matter", matter)
console.log("\nRequired slots:")
for (const r of reqs) {
  const pinned = docs.find((d) => d.synaps_doctype_id === r.synaps_doctype_id)
  const byType = r.document_type_id
    ? docs.find((d) => d.synaps_doctype_id == null && d.document_type_id === r.document_type_id)
    : null
  const doc = pinned || byType
  console.log(
    `- [${r.kind}] ${r.synaps_name} -> ${
      doc ? `${doc.type_name || doc.file_name} | confirmed=${doc.confirmed}` : "MISSING"
    }`,
  )
}

console.log("\nAll documents:")
for (const d of docs) {
  console.log(`- ${d.type_name || "Other"} | confirmed=${d.confirmed} | status=${d.status}`)
}

await c.end()
