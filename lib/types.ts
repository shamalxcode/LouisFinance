/** Shapes shared by the API route handlers and the screens that call them. */

export type ClaimantCategory = "Adult" | "Minor" | "Deceased"

export interface Option {
  id: number
  name: string
}

export interface Lookups {
  matterTypes: Option[]
  legalStatuses: Option[]
  products: Option[]
}

/** One slot on the "documents you need" checklist. */
export interface RequiredDocument {
  /** The Synaps document type (the checklist slot). */
  synapsDoctypeId: number
  /** Synaps's own label: what the attorney sees. */
  name: string
  /** Our AI document type id when the slot is mapped, so the AI can tick it off. */
  documentTypeId: number | null
  /** Name the AI classifier uses for this slot (our type's name, otherwise the Synaps name). */
  matchName: string
  /** "always" = must be supplied; "one_of" = at least one of the group; "optional" = nice to have, not blocking. */
  kind: "always" | "one_of" | "optional"
}

export interface DraftFile {
  fileName: string
  fileSize: number | null
  isUploaded: boolean
}

export interface Draft {
  id: number
  ref: string
  matterNumber: string | null
  matterTypeId: number | null
  legalStatusId: number | null
  productId: number | null
  claimantCategory: ClaimantCategory
  stage: string | null
  savedAt: string
  files: DraftFile[]
}

export type DraftInput = Partial<Omit<Draft, "id" | "ref" | "savedAt" | "files">> & { id?: number }

export type MatterStatusName = "Draft" | "Submitted" | "Failed"

/** A row of the Matters table: a real matter, or a saved draft that has not become one yet. */
export interface MatterRow {
  kind: "matter" | "draft"
  /** Database id inside its own table. */
  rawId: number
  /** The draft this row came from (itself, for a draft). The documents screen is addressed by it. */
  draftId: number | null
  name: string
  ref: string
  type: string
  legalStatus: string
  product: string
  status: MatterStatusName
  hasDocuments: boolean
  /** True when at least one document was cut out of a bundle. */
  hasBundle: boolean
  updatedAt: string
}

export const CLAIMANT_CATEGORIES: ClaimantCategory[] = ["Adult", "Minor", "Deceased"]

/** One value the AI read from a document, and what the user has confirmed it to be. */
export interface DocumentField {
  id: number
  label: string
  aiValue: string | null
  value: string | null
  /** 0 to 100. */
  confidence: number | null
  page: number | null
  /** A person has confirmed (or corrected) this value. */
  confirmed: boolean
}

/** A document on a matter (a bundle's sub-documents each get their own). */
export interface MatterDocumentView {
  id: number
  name: string
  /** Null for a document the AI could not place ("found extra"). */
  documentTypeId: number | null
  typeName: string | null
  /** Checklist slot (Synaps document type id) this document was pinned to by hand, if any. */
  slotId: number | null
  pages: number
  /** Pages of the uploaded file this document came from. */
  pageNumbers: number[]
  /** 0 to 100. */
  confidence: number | null
  status: string
  confirmed: boolean
  uploadedAt: string
  /** How long the file took to reach storage, in milliseconds. Null for documents saved before this was recorded. */
  uploadMs: number | null
  /** How long the read took, in milliseconds. */
  processingMs: number | null
  /** Tokens spent reading this document. */
  tokens: number | null
  /** Short-lived link to open the file, or null if it is missing. */
  viewUrl: string | null
  fields: DocumentField[]
}

export interface DraftDocuments {
  /** Null until the first file has been read. */
  matterId: number | null
  /** Where the matter is in its life; null while it is only a draft. Documents can only change in "Draft". */
  status: MatterStatusName | null
  documents: MatterDocumentView[]
}

/** A document type the reader knows, for "this is actually a ..." corrections. */
export interface DocumentTypeOption {
  id: number
  name: string
}

/** Where the AI is up to with one uploaded file. */
export interface ReadJob {
  id: string
  status: "queued" | "running" | "done" | "failed"
  /** 0 to 100. */
  progress: number
  /** Plain-English line for the screen. */
  stage: string
  error: string | null
}

/** Sent back for each file when asking to upload. */
export interface UploadTarget {
  fileId: number
  fileName: string
  path: string
  token: string
}

export interface UploadRequestFile {
  name: string
  size: number
  type: string
}

/** Largest file we accept: the storage plan's per-file limit. Big files go to Gemini through its file service. */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024
export const MAX_FILES_PER_UPLOAD = 20
