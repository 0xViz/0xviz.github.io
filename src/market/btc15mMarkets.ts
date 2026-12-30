/** The 15-minute BTC markets the BTC 15m Watchlist lists and a BTC 15m Odds card can show. */

/** `code` and `label` are the short names of the card. */
export const BTC_15M_MARKETS = [
  { id: 'polymarket', name: 'Polymarket', detail: 'Chainlink', code: 'PM', label: 'Polymarket' },
  { id: 'lighter', name: 'Lighter', detail: 'Chainlink', code: 'LT', label: 'Lighter' },
  { id: 'outfox-chainlink', name: 'Outfox', detail: 'Hyperliquid · Chainlink', code: 'HL', label: 'HL Outfox · Chainlink' },
  { id: 'outfox-perp', name: 'Outfox', detail: 'Hyperliquid · BTC perp trades', code: 'HL', label: 'HL Outfox · Perp trades' },
  { id: 'outcome-mark', name: 'Outcome', detail: 'Hyperliquid · BTC mark price', code: 'HL', label: 'HL Outcome · Mark price' },
] as const

export type Btc15mMarketId = (typeof BTC_15M_MARKETS)[number]['id']

export function isBtc15mMarketId(value: unknown): value is Btc15mMarketId {
  return BTC_15M_MARKETS.some(({ id }) => id === value)
}

/** With a wider spread the middle says little. Outfox is often near 10¢, so the limit is above that. */
const MAX_SPREAD = 20

/** Price of Up in cents; `null` while buyers and sellers are too far apart for one. */
export function middlePrice({ bid, ask }: { bid: number; ask: number }): number | null {
  return ask - bid <= MAX_SPREAD ? (bid + ask) / 2 : null
}
