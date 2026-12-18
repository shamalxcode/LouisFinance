import { ROUTES } from "@/lib/routes"

/* Sample dashboard data. Replace with API responses; the shapes below are what the UI needs. */

export interface MatterStage {
  title: string
  count: number
  /** Total claim value of the stage, in dollars. */
  value: number
  color: string
  actionLabel: string
}

export const STAGES: MatterStage[] = [
  { title: "Draft", count: 17, value: 15136459, color: "#A9BCDC", actionLabel: "Finish drafts" },
  { title: "Submitted", count: 45, value: 76967229, color: "#17704F", actionLabel: "See submitted" },
  { title: "Failed", count: 6, value: 4267498, color: "#B42318", actionLabel: "See what failed" },
]

export const TOTAL_MATTERS = STAGES.reduce((sum, s) => sum + s.count, 0)
export const TOTAL_VALUE = STAGES.reduce((sum, s) => sum + s.value, 0)

export interface KeyFigure {
  label: string
  value: string
  note: string
}

export const KEY_FIGURES: KeyFigure[] = [
  { label: "Total estimated value", value: "$96,371,186", note: "24 matters calculated, 44 to go" },
  { label: "Average claim value", value: "$4,015,466", note: "Across the 24 calculated" },
  { label: "Highest claim value", value: "$8,045,287", note: "Mateo Luis Fernandez" },
  { label: "Pre-approval issued", value: "$645,000", note: "On 6 approved matters" },
]

export interface BreakdownTab {
  label: string
  /** Appended to every value, e.g. "%". */
  unit: string
  rows: Array<[label: string, value: number]>
}

export const BREAKDOWN_TABS: BreakdownTab[] = [
  {
    label: "Matter type",
    unit: "%",
    rows: [
      ["Motor: driver", 41],
      ["Motor: passenger", 19],
      ["Workplace injury", 12],
      ["Medical negligence", 7],
      ["Property damage", 6],
      ["Bridging finance", 4],
      ["Fee funding", 4],
      ["Settlement Finance", 3],
      ["Secured finance", 3],
    ],
  },
  {
    label: "Legal status",
    unit: "%",
    rows: [
      ["Summons Issued", 66],
      ["Claim Lodged with RAF", 10],
      ["Awaiting first trial date (Merits and Quantum)", 7],
      ["Settled / Court order - awaiting payment", 6],
      ["Plea received", 3],
      ["Postponed - awaiting new trial date", 3],
      ["Notice of Intention to Defend", 3],
      ["Obtaining reports prior to lodgment (with RAF)", 1],
    ],
  },
  {
    label: "Product",
    unit: "%",
    rows: [
      ["Current Finance", 74],
      ["Current and Reserved, 36 month", 10],
      ["Reserved Finance", 9],
      ["Reserved, 36 month", 4],
      ["Current and Reserved Finance", 1],
      ["Deposit Finance", 1],
    ],
  },
  {
    label: "Claim size",
    unit: "",
    rows: [
      ["Up to $1m", 0],
      ["$1m to $3m", 9],
      ["$3m to $5m", 7],
      ["Above $5m, reviewed by hand", 8],
    ],
  },
  {
    label: "Month created",
    unit: "",
    rows: [
      ["October", 36],
      ["November", 28],
      ["December to date", 4],
    ],
  },
]

export interface ResumeItem {
  name: string
  note: string
  href: string
}

/** "Pick up where you left off" */
export const RESUME_ITEMS: ResumeItem[] = [
  { name: "Elena Grace Moretti", note: "3 details to check on the claim form", href: ROUTES.checkDetails },
  { name: "Amelia Rose Carter", note: "Matter 115, documents still to add", href: ROUTES.addDocuments },
  { name: "Yuki Tanaka", note: "Matter 108, documents still to add", href: ROUTES.addDocuments },
  { name: "Noah Lindgren", note: "Matter 103, documents still to add", href: ROUTES.addDocuments },
]

export const DRAFT_COUNT = STAGES[0].count
