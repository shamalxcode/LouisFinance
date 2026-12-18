import pg from "pg"

const c = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await c.connect()

console.log("--- synaps doctype ---")
console.table(
  (
    await c.query(`select id, name, type, active from synaps_doctype where name ilike '%quantum assessment%'`)
  ).rows,
)

console.log("--- ai document type ---")
console.table(
  (
    await c.query(`
      select id, name, synaps_doctype_id, left(coalesce(ai_description,''), 120) as d
      from document_type
      where name ilike '%quantum assessment%'
         or synaps_doctype_id in (select id from synaps_doctype where name ilike '%quantum assessment%')
    `)
  ).rows,
)

console.log("--- latest matter documents ---")
console.table(
  (
    await c.query(`
      select m.id as matter_id, m.matter_number, md.id, left(md.file_name, 55) as file_name,
             dt.name as ai_type, md.status
      from matter m
      join matter_document md on md.matter_id = m.id and not md.is_deleted
      left join document_type dt on dt.id = md.document_type_id
      where m.id = (select max(id) from matter)
      order by md.id
    `)
  ).rows,
)

await c.end()
