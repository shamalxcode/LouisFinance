// Dev check of the whole upload + AI path against the running dev server (http://localhost:3000).
// Builds a small bundle PDF (affidavit x2 pages, ID document, fee agreement x2 pages), uploads it
// the way the browser will, waits for the AI, and prints what was found. Never prints keys.
// Run: node --env-file=.env.local scripts/e2e-upload.mjs
import { createClient } from "@supabase/supabase-js"
import { PDFDocument, StandardFonts } from "pdf-lib"

const BASE = process.env.BASE_URL ?? "http://localhost:3000"
const api = async (url, init) => {
  const res = await fetch(BASE + url, { ...init, headers: { "content-type": "application/json" } })
  const json = await res.json()
  if (json.error) throw new Error(`${url} -> ${res.status} ${json.error}`)
  return json.data
}

async function makeBundle() {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const pages = [
    ["AFFIDAVIT", "I, the undersigned, ELENA GRACE MORETTI, do hereby make oath and state that:", "1. I was the driver of a motor vehicle on 14 March 2025 on the N1 near Midrand.", "2. The collision happened when another vehicle struck me from behind."],
    ["AFFIDAVIT (continued)", "3. I suffered injuries and was taken to hospital.", "I know and understand the contents of this declaration.", "COMMISSIONER OF OATHS", "Signed at Johannesburg on 2 April 2025"],
    ["REPUBLIC OF SOUTH AFRICA", "IDENTITY CARD", "Surname: MORETTI", "Forenames: ELENA GRACE", "Identity Number: 9001015800087", "Date of Birth: 01 JAN 1990", "Department of Home Affairs"],
    ["CONTINGENCY FEE AGREEMENT", "Between: Moretti & Associates Attorneys and ELENA GRACE MORETTI (the client)", "The attorney will charge a contingency fee of 25% of the amount recovered, capped as per the Contingency Fees Act 66 of 1997.", "The client appoints the attorney to pursue the Road Accident Fund claim."],
    ["CONTINGENCY FEE AGREEMENT - signature page", "Signed by the client: E G Moretti", "Signed for the attorneys: J Smith", "Date: 20 March 2025", "Witness: A Nkosi"],
  ]
  for (const [title, ...lines] of pages) {
    const page = pdf.addPage([595, 842])
    page.drawText(title, { x: 60, y: 760, size: 20, font: bold })
    lines.forEach((l, i) => page.drawText(l, { x: 60, y: 710 - i * 26, size: 12, font }))
  }
  return Buffer.from(await pdf.save())
}

const buffer = await makeBundle()
console.log(`Bundle: ${buffer.length} bytes, 5 pages`)

const draft = await api("/api/drafts", {
  method: "POST",
  body: JSON.stringify({
    matterNumber: `E2E-${Date.now()}`,
    matterTypeId: 6,
    legalStatusId: 13,
    productId: Number(process.env.PRODUCT_ID ?? 7),
    claimantCategory: "Adult",
    stage: "Upload",
  }),
})
console.log("Draft", draft.id)

const [target] = await api(`/api/drafts/${draft.id}/files`, {
  method: "POST",
  body: JSON.stringify({ files: [{ name: "bundle.pdf", size: buffer.length, type: "application/pdf" }] }),
})

const browserClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
const up = await browserClient.storage.from("ai-matters").uploadToSignedUrl(target.path, target.token, buffer, {
  contentType: "application/pdf",
})
if (up.error) throw new Error("Upload failed: " + up.error.message)
console.log("Uploaded to storage")

const started = await api(`/api/drafts/${draft.id}/process`, { method: "POST", body: JSON.stringify({ fileId: target.fileId }) })
console.log("Job", started.jobId)

for (;;) {
  const job = await api(`/api/jobs/${started.jobId}`)
  console.log(`  ${String(job.progress).padStart(3)}%  ${job.status}  ${job.stage}`)
  if (job.status === "done" || job.status === "failed") {
    if (job.error) console.log("  error:", job.error)
    break
  }
  await new Promise((r) => setTimeout(r, 2500))
}

const result = await api(`/api/drafts/${draft.id}/documents`)
console.log("Matter", result.matterId)
for (const d of result.documents) {
  console.log(`- ${d.typeName ?? "(extra)"}  pages ${d.pageNumbers.join(",")}  conf ${d.confidence}  ${d.status}  link:${d.viewUrl ? "yes" : "no"}`)
  for (const f of d.fields) console.log(`    ${f.label}: ${f.value ?? "-"} (${f.confidence})`)
}
console.log("DRAFT_ID=" + draft.id)
