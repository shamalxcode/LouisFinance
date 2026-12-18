import pg from "pg"
const draftId = Number(process.argv[2] || 11)
const c = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await c.connect()
const rows = (
  await c.query(
    `select dt.name as doc_type, md.file_name, f.label, f.value, f.confidence, f.confirmed, md.confirmed as doc_confirmed
     from matter m
     join matter_document md on md.matter_id = m.id and not md.is_deleted
     join matter_document_field f on f.matter_document_id = md.id
     left join document_type dt on dt.id = md.document_type_id
     where m.origin_draft_id = $1
     order by md.id, f.id`,
    [draftId],
  )
).rows

const needs = rows.filter((r) => {
  if (r.confirmed) return false
  if (!r.value || !String(r.value).trim()) return true
  return r.confidence !== null && Number(r.confidence) < 70
})

console.log("Fields that need an eye (" + needs.length + "):")
for (const r of needs) {
  console.log(`- [${r.doc_type}] ${r.label} | value=${JSON.stringify(r.value)} | conf=${r.confidence} | fieldConfirmed=${r.confirmed}`)
}
console.log("\nDocuments not confirmed:")
const docs = [...new Map(rows.map((r) => [r.file_name, r])).values()]
for (const r of docs) {
  if (!r.doc_confirmed) console.log(`- ${r.doc_type} (${r.file_name})`)
}
await c.end()
