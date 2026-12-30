/** The 15-minute BTC markets the BTC 15m Watchlist lists and a BTC 15m Odds card can show. */

export const BTC_15M_MARKETS = [
  { id: 'polymarket', name: 'Polymarket', shortName: 'Poly', detail: 'Chainlink' },
  { id: 'lighter', name: 'Lighter', shortName: 'Lighter', detail: 'Chainlink' },
  { id: 'outfox-chainlink', name: 'Outfox', shortName: 'Outfox', detail: 'Hyperliquid · Chainlink' },
  { id: 'outfox-perp', name: 'Outfox', shortName: 'Outfox', detail: 'Hyperliquid · BTC perp trades' },
  { id: 'outcome-mark', name: 'Outcome', shortName: 'Outcome', detail: 'Hyperliquid · BTC mark price' },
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
