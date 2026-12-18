/* Static options for the "Start a new matter" form. Matter types, legal statuses and products live in the database. */

import type { ClaimantCategory } from "@/lib/types"

/** The three claimant choices, in the order shown. `category` is what is saved in the database. */
export const CLAIMANTS: Array<{ title: string; description: string; category: ClaimantCategory }> = [
  { title: "The injured adult", description: "They are claiming for their own injuries.", category: "Adult" },
  { title: "A child", description: "The injured person is under 18.", category: "Minor" },
  {
    title: "Dependants",
    description: "The breadwinner died and the family is claiming for loss of support.",
    category: "Deceased",
  },
]

const COUNT_WORDS = ["four", "five", "six", "seven", "eight", "nine", "ten"]

/** 4 -> "four" */
export function countWord(n: number) {
  return COUNT_WORDS[n - 4] ?? String(n)
}
