/* Systems a matter can be sent to, and the field mapping for each one. */

export interface MappingRow {
  /** Our detail, e.g. "Claimant". */
  detail: string
  value: string
  /** Where it goes in the other system. Empty when the user must choose (see `needsAccount`). */
  target: string
  /** Not sent unless the user turns it on. */
  offByDefault?: boolean
  /** The user must pick an account before sending. */
  needsAccount?: boolean
}

export interface TargetSystem {
  name: string
  summary: string
  description: string
  privacyNote: string
  /** Message shown once sent. */
  confirmation: string
  /** Not selected when the page opens. */
  offByDefault?: boolean
  mapping: MappingRow[]
}

export const SYSTEMS: TargetSystem[] = [
  {
    name: "Clio",
    summary: "Matter, claim value and note",
    description: "Creates one new matter in Clio.",
    privacyNote: "Injuries go across because the legal team needs them.",
    confirmation: "Received as matter 20418",
    mapping: [
      { detail: "Claimant", value: "Elena Grace Moretti", target: "Contact name" },
      { detail: "Date of birth", value: "14 February 1988", target: "Contact date of birth" },
      { detail: "Matter type", value: "Motor: passenger", target: "Practice area" },
      { detail: "Date of accident", value: "14 March 2025", target: "Custom field: incident date" },
      { detail: "Injuries", value: "Fractured left femur, whiplash", target: "Matter note" },
      { detail: "Claim value", value: "$3,058,800.00", target: "Custom field: claim value" },
      { detail: "Pre-approval", value: "$611,760.00", target: "Custom field: pre-approval" },
      { detail: "Documents", value: "4 files", target: "Matter documents" },
    ],
  },
  {
    name: "Xero",
    summary: "Contact and draft invoice",
    description: "Creates a draft. Nothing is posted until someone approves it in Xero.",
    privacyNote: "Injuries and date of birth are off by default, as accounts staff do not need them.",
    confirmation: "Draft invoice created",
    mapping: [
      { detail: "Claimant", value: "Elena Grace Moretti", target: "Contact name" },
      { detail: "Matter reference", value: "BDL-2026-0420", target: "Tracking option" },
      { detail: "Pre-approval", value: "$611,760.00", target: "Draft invoice amount" },
      { detail: "Account", value: "Needed by Xero", target: "", needsAccount: true },
      { detail: "Claim summary", value: "1 PDF", target: "Invoice attachment" },
      { detail: "Date of birth", value: "14 February 1988", target: "Contact note", offByDefault: true },
      { detail: "Injuries", value: "Fractured left femur, whiplash", target: "Contact note", offByDefault: true },
    ],
  },
  {
    name: "SharePoint",
    summary: "Sorted documents",
    description: "Makes a folder called Moretti, BDL-2026-0420.",
    privacyNote: "Anyone with access to that folder can open the documents.",
    confirmation: "4 files and a spreadsheet saved",
    mapping: [
      { detail: "Claimant's ID document", value: "1 page", target: "01 Identity" },
      { detail: "Fee agreement", value: "4 pages", target: "02 Agreements" },
      { detail: "Claim form", value: "6 pages", target: "03 Claim" },
      { detail: "Proof of claim value", value: "18 pages", target: "04 Value" },
      { detail: "All checked details", value: "Spreadsheet", target: "Matter details.xlsx" },
    ],
  },
  {
    name: "Spreadsheet",
    summary: "A file for anything else",
    description: "Makes one row per matter for any system that can import a file.",
    privacyNote: "Someone still needs to import the file.",
    confirmation: "Spreadsheet ready to download",
    offByDefault: true,
    mapping: [
      { detail: "Claimant", value: "Elena Grace Moretti", target: "Column A" },
      { detail: "Matter reference", value: "BDL-2026-0420", target: "Column B" },
      { detail: "Matter type", value: "Motor: passenger", target: "Column C" },
      { detail: "Pre-approval", value: "$611,760.00", target: "Column D" },
    ],
  },
]

/** Index of Xero in SYSTEMS: it is the only system that needs an account chosen. */
export const XERO_INDEX = SYSTEMS.findIndex((s) => s.name === "Xero")

/** The system whose send fails the first time (to show the "try again" path). */
export const FAILING_SYSTEM_INDEX = SYSTEMS.findIndex((s) => s.name === "SharePoint")

export const XERO_ACCOUNTS = ["Disbursements funded", "Client funding", "Work in progress"]

/** How fast each system "sends": percent per tick. */
export const SEND_SPEED = [4.2, 3, 3.4, 5]
