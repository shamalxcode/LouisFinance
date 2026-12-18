// Prints a small test PDF (a court order settling quantum) as base64, for browser upload tests.
import { PDFDocument, StandardFonts } from "pdf-lib"

const pdf = await PDFDocument.create()
const font = await pdf.embedFont(StandardFonts.Helvetica)
const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
const page = pdf.addPage([595, 842])
page.drawText("IN THE HIGH COURT OF SOUTH AFRICA", { x: 60, y: 770, size: 16, font: bold })
page.drawText("GAUTENG DIVISION, PRETORIA     Case No: 48213/2025", { x: 60, y: 745, size: 11, font })
page.drawText("COURT ORDER", { x: 60, y: 700, size: 20, font: bold })
const lines = [
  "In the matter between ELENA GRACE MORETTI (Plaintiff) and THE ROAD ACCIDENT FUND (Defendant).",
  "BY AGREEMENT between the parties, the following order is made:",
  "1. The Defendant shall pay the Plaintiff the amount of R 850 000.00 in full and final settlement",
  "   of the Plaintiff's claim for general damages and loss of earnings (quantum).",
  "2. Payment shall be made within 180 days of this order.",
  "3. The Defendant shall pay the Plaintiff's taxed party and party costs.",
  "Dated at Pretoria on 11 November 2025.   BY ORDER OF THE COURT   REGISTRAR",
]
lines.forEach((l, i) => page.drawText(l, { x: 60, y: 660 - i * 24, size: 11, font }))
process.stdout.write(Buffer.from(await pdf.save()).toString("base64"))
