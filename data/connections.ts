/* Systems the firm can connect, grouped by what they do. */

export type ConnectionKind = "Connects directly" | "Sends a file" | "Needs vendor access"

export interface Connection {
  name: string
  kind: ConnectionKind
  /** One line: what the system receives. */
  gets: string
  /** The list shown in the side panel. */
  receives: string[]
}

export interface ConnectionGroup {
  title: string
  items: Connection[]
}

const DIRECT: ConnectionKind = "Connects directly"
const FILE: ConnectionKind = "Sends a file"
const VENDOR: ConnectionKind = "Needs vendor access"

export const CONNECTION_GROUPS: ConnectionGroup[] = [
  {
    title: "Practice and case management",
    items: [
      { name: "Clio", kind: DIRECT, gets: "Matters, contacts and documents", receives: ["Matter and parties", "Claimant contact details", "Documents in the matter", "Note with the claim summary"] },
      { name: "Filevine", kind: DIRECT, gets: "Case details and documents", receives: ["Case and parties", "Documents in the case", "Claim value and status"] },
      { name: "Actionstep", kind: DIRECT, gets: "Matters, parties and documents", receives: ["Matter and parties", "Documents in the matter", "Task when something needs checking"] },
      { name: "LEAP", kind: VENDOR, gets: "Matters, parties and documents", receives: ["Matter and parties", "Documents in the matter"] },
      { name: "Smokeball", kind: VENDOR, gets: "Matters, parties and documents", receives: ["Matter and parties", "Documents in the matter"] },
    ],
  },
  {
    title: "Insurance and CRM",
    items: [
      { name: "Guidewire ClaimCenter", kind: DIRECT, gets: "Claim details and evidence", receives: ["Claimant and incident details", "Claim value with its breakdown", "Documents on the claim", "Activity when something needs checking"] },
      { name: "Salesforce", kind: DIRECT, gets: "Contacts and cases", receives: ["Contact", "Case with the claim value", "Link to the source documents"] },
    ],
  },
  {
    title: "Accounting",
    items: [
      { name: "Xero", kind: DIRECT, gets: "Contacts and draft invoices", receives: ["Contact", "Draft invoice for you to approve", "Matter number as a tracking option", "Claim summary as an attachment"] },
      { name: "QuickBooks Online", kind: DIRECT, gets: "Customers and draft invoices", receives: ["Customer", "Invoice for you to approve", "Matter number as the reference"] },
      { name: "NetSuite", kind: DIRECT, gets: "Customers and transactions", receives: ["Customer", "Transaction for you to approve", "Matter number as the reference"] },
    ],
  },
  {
    title: "Documents and alerts",
    items: [
      { name: "SharePoint and OneDrive", kind: DIRECT, gets: "Sorted documents, one folder per matter", receives: ["Documents, renamed and sorted", "Details as a spreadsheet", "Change log as a PDF"] },
      { name: "NetDocuments", kind: DIRECT, gets: "Documents filed to the right workspace", receives: ["Documents with their details", "Change log as a PDF"] },
      { name: "iManage Work", kind: VENDOR, gets: "Documents filed to the right workspace", receives: ["Documents with their details", "Change log as a PDF"] },
      { name: "Outlook and Teams", kind: DIRECT, gets: "Deadlines and messages to your team", receives: ["Court and filing dates", "Message when a matter needs you"] },
    ],
  },
  {
    title: "Anything else",
    items: [
      { name: "Your own system", kind: DIRECT, gets: "A live feed your developers can use", receives: ["Every checked detail as it changes", "Status updates", "Documents by secure link"] },
      { name: "Scheduled spreadsheet", kind: FILE, gets: "A daily file to a secure folder", receives: ["New and changed matters", "One row per matter"] },
    ],
  },
]

export const ALL_CONNECTIONS: Connection[] = CONNECTION_GROUPS.flatMap((g) => g.items)

/** Systems that are already connected when the page opens. */
export const INITIALLY_CONNECTED = ["Clio", "Xero", "SharePoint and OneDrive", "Scheduled spreadsheet"]

export const CONNECTION_FILTERS = ["All", "Connected", DIRECT, FILE, VENDOR] as const
export type ConnectionFilter = (typeof CONNECTION_FILTERS)[number]

export const KIND_DESCRIPTION: Record<ConnectionKind, string> = {
  "Connects directly": "Signs in once, then sends details straight across.",
  "Sends a file": "Makes a file in the right layout for someone to import.",
  "Needs vendor access": "The vendor has to open access for your firm first.",
}

export const KIND_ACTION: Record<ConnectionKind, string> = {
  "Connects directly": "Connect ",
  "Sends a file": "Set up the file for ",
  "Needs vendor access": "Request access to ",
}

export const SEND_TIMING = ["As soon as an evaluator approves", "Only when someone presses send"]
