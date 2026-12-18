/* The sample handwritten claim form (page 2 of 6) and what the reader made of it. */

export interface ClaimFormField {
  label: string
  /** What is written on the page. */
  handwritten: string
  /** What the reader typed up. */
  value: string
  /** Position and width of the box on the page: x/width in %, y in px. */
  x: number
  y: number
  width: number
  /** Slight tilt of the handwriting, for realism. */
  tilt: string
  /** Set when the reader is not sure: explains why a person should check. */
  doubt?: string
  /** The suggested correction for a doubtful field. */
  suggestion?: string
}

export const CLAIM_FORM_FIELDS: ClaimFormField[] = [
  { label: "Full name", handwritten: "Elena Grace Moretti", value: "Elena Grace Moretti", x: 6, y: 92, width: 56, tilt: "-.6deg" },
  { label: "Date of birth", handwritten: "14 Feb 1988", value: "14 February 1988", x: 65, y: 92, width: 29, tilt: ".5deg" },
  {
    label: "Date of accident",
    handwritten: "14/03/2025",
    value: "19 March 2025",
    x: 6,
    y: 176,
    width: 33,
    tilt: "-1deg",
    doubt: "The 4 could be a 9. The police report attached to this form says 14 March 2025.",
    suggestion: "14 March 2025",
  },
  { label: "Police case number", handwritten: "PR-2025-21203", value: "PR-2025-21203", x: 43, y: 176, width: 51, tilt: ".3deg" },
  { label: "Place of accident", handwritten: "Ring Road, exit 14", value: "Ring Road, exit 14", x: 6, y: 260, width: 88, tilt: "-.3deg" },
  { label: "Role in accident", handwritten: "Passenger", value: "Passenger", x: 6, y: 344, width: 36, tilt: ".6deg" },
  {
    label: "Injuries",
    handwritten: "Fract. L femur, whiplash",
    value: "Fractured left tibia, whiplash",
    x: 6,
    y: 428,
    width: 88,
    tilt: "-.5deg",
    doubt: 'The word after "L" is cramped. The hospital record attached to this form says femur.',
    suggestion: "Fractured left femur, whiplash",
  },
  { label: "Occupation", handwritten: "Site engineer", value: "Site engineer", x: 6, y: 512, width: 40, tilt: ".4deg" },
  {
    label: "Monthly income",
    handwritten: "$8,500",
    value: "$3,500.00",
    x: 50,
    y: 512,
    width: 44,
    tilt: "-.8deg",
    doubt: "The first digit could be a 3 or an 8. The payslip attached to this form shows $8,500.00.",
    suggestion: "$8,500.00",
  },
  { label: "Hospital treated at", handwritten: "City General Hospital", value: "City General Hospital", x: 6, y: 596, width: 88, tilt: ".2deg" },
]

/** Index of the field that is selected when the page opens. */
export const FIRST_DOUBT_INDEX = CLAIM_FORM_FIELDS.findIndex((f) => f.doubt)
