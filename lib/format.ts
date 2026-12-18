/**
 * Formatting helpers. They are intentionally locale-independent so the server and
 * the browser always render the same text (no hydration mismatches).
 */

/** 1234567 -> "1,234,567" */
export function formatNumber(value: number) {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",")
}

/** 4015466 -> "$4,015,466" */
export function formatMoney(value: number) {
  return `$${formatNumber(value)}`
}

/** 3656908.97 -> "$3,656,908.97" */
export function formatMoneyExact(value: number) {
  const [whole, cents] = value.toFixed(2).split(".")
  return `$${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`
}

/** 4.2 -> "$4.2m" */
export function formatMillions(value: number, digits = 1) {
  return `$${value.toFixed(digits)}m`
}
