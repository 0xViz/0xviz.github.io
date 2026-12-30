/** The 15-minute rounds of Polymarket's BTC markets, and their prices as text. */

export const ROUND_SECONDS = 15 * 60

/** Rounds start at :00, :15, :30 and :45. */
export function roundStart(time: number): number {
  return Math.floor(time / ROUND_SECONDS) * ROUND_SECONDS
}

/** `m:ss` until the round that starts at `start` ends. */
export function formatRoundCountdown(start: number, now: number): string {
  const left = Math.min(ROUND_SECONDS, Math.max(0, Math.ceil(start + ROUND_SECONDS - now)))
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
}

/** Whole cents, with a decimal near 0 and 100, where Polymarket trades in tenths. */
export function formatCents(value: number): string {
  const isEdge = value < 4 || value > 96
  return `${isEdge ? value.toFixed(1) : Math.round(value)}¢`
}

/** Both prices as text that adds up to 100¢. */
export function formatOdds(up: number): { up: string; down: string } {
  const text = formatCents(up)
  return { up: text, down: formatCents(100 - Number.parseFloat(text)) }
}
