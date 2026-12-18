/* Sample claim value, split into the parts the evaluator will look at. */

export interface ClaimValuePart {
  title: string
  amount: number
  color: string
  /** Where in the documents the figure comes from. */
  source: string
}

export const CLAIM_VALUE_PARTS: ClaimValuePart[] = [
  { title: "Future loss of earnings", amount: 1480000, color: "#12294D", source: "actuary report, page 11" },
  { title: "General damages", amount: 650000, color: "#1F56C0", source: "actuary report, page 14" },
  { title: "Future medical costs", amount: 642500, color: "#6C97DF", source: "actuary report, page 9" },
  { title: "Past medical costs", amount: 184300, color: "#A9BCDC", source: "actuary report, page 6" },
  { title: "Past loss of earnings", amount: 102000, color: "#E0B62B", source: "claim form, page 2" },
]

export const CLAIM_VALUE_TOTAL = CLAIM_VALUE_PARTS.reduce((sum, p) => sum + p.amount, 0)

/** Pre-approval is 20% of the estimate. */
export const PRE_APPROVAL_AMOUNT = CLAIM_VALUE_TOTAL * 0.2

/** Checks shown next to the send button. */
export const SEND_CHECKS = ["4 of 4 documents read", "3 details checked by you", "All 16 business rules passed"]
