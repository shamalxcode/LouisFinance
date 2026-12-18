import pg from "pg"
const c = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL, ssl: { rejectUnauthorized: false } })
await c.connect()
const id = (await c.query(`select id from synaps_doctype where name = 'Quantum Assessment (by attorney)'`)).rows[0].id
console.log("doctype", id)
console.table(
  (
    await c.query(
      `select a.legal_status_id, l.name
       from legal_status_doctype_required_always a
       join legal_status l on l.id = a.legal_status_id
       where a.doctype_id = $1 order by l.rank`,
      [id],
    )
  ).rows,
)
console.table(
  (
    await c.query(
      `select a.legal_status_id, l.name
       from legal_status_doctype_one_required a
       join legal_status l on l.id = a.legal_status_id
       where a.doctype_id = $1`,
      [id],
    )
  ).rows,
)
console.table(
  (
    await c.query(
      `select a.matter_type_id, t.name
       from matter_type_doctype_required_always a
       join matter_type t on t.id = a.matter_type_id
       where a.doctype_id = $1`,
      [id],
    )
  ).rows,
)
await c.end()
