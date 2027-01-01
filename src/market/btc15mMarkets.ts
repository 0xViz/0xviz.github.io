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

export const BTC_15M_MARKET_URLS: Record<Btc15mMarketId, (start: number) => string> = {
  polymarket: (start) => `https://polymarket.com/event/btc-updown-15m-${start}`,
  lighter: (start) => `https://app.lighter.xyz/binary-options/btc-updown-15m-${start}`,
  'outfox-chainlink': () => 'https://outfox.trade/',
  'outfox-perp': () => 'https://outfox.trade/',
  'outcome-mark': () => 'https://outcome.xyz/markets/crypto/out-btc-15m',
}

export function isBtc15mMarketId(value: unknown): value is Btc15mMarketId {
  return BTC_15M_MARKETS.some(({ id }) => id === value)
}

/** With a wider spread the middle says little. Outfox is often near 10¢, so the limit is above that. */
const MAX_SPREAD = 20

/** Price of Up in cents; `null` while buyers and sellers are too far apart for one. */
export function middlePrice({ bid, ask }: { bid: number; ask: number }): number | null {
  return ask - bid <= MAX_SPREAD ? (bid + ask) / 2 : null
}

/**
 * Markets that are the same bet: all three compare the 60-second Chainlink average at the end of
 * the round with the one at its start, so exactly one of Up here and Down there pays. The others
 * have a target and a closing price of their own, and both sides could lose.
 */
export const SAME_BET_MARKETS = [
  'polymarket',
  'lighter',
  'outfox-chainlink',
] as const satisfies readonly Btc15mMarketId[]
/** Outfox rounds the target to cents. */
const MAX_TARGET_GAP = 0.02

export type CheapestPair = {
  up: Btc15mMarketId
  down: Btc15mMarketId
  /** In cents, before fees. */
  upPrice: number
  downPrice: number
  cost: number
}

type PairReading = {
  quote: { bid: number; ask: number } | null
  target: number | null
  live: boolean
}

/**
 * The cheapest Up and the cheapest Down that surely belong together; `null` without an offer.
 * A market whose target is not known yet is left out: only equal targets make it the same bet.
 */
export function cheapestPair(rows: Record<Btc15mMarketId, PairReading>): CheapestPair | null {
  const targets = SAME_BET_MARKETS.flatMap((id) => rows[id].target ?? [])
  if (Math.max(...targets) - Math.min(...targets) > MAX_TARGET_GAP) return null
  const offers = SAME_BET_MARKETS.flatMap((id) => {
    const { quote, live, target } = rows[id]
    return quote && live && target !== null ? [{ id, up: quote.ask, down: 100 - quote.bid }] : []
  })
  const cheapest = (side: 'up' | 'down') =>
    offers
      // 100¢ stands for a side that nobody offers.
      .filter((offer) => offer[side] < 100)
      .map((offer) => ({ id: offer.id, price: offer[side] }))
      .sort((a, b) => a.price - b.price)
      .at(0)
  const up = cheapest('up')
  const down = cheapest('down')
  if (!up || !down) return null
  return {
    up: up.id,
    down: down.id,
    upPrice: up.price,
    downPrice: down.price,
    cost: Math.round((up.price + down.price) * 10) / 10,
  }
}

/** What the markets expect, in one sentence; `prices` are those of Up in cents. */
export function describeLean(prices: readonly number[]): string {
  const up = prices.filter((price) => price > 50).length
  const down = prices.filter((price) => price < 50).length
  if (up === down) return 'Markets are split'
  if (prices.length === 1) return `The only market says ${up ? 'Up' : 'Down'}`
  const [count, side] = up > down ? [up, 'Up'] : [down, 'Down']
  return count === prices.length
    ? `All ${count} markets say ${side}`
    : `${count} of ${prices.length} markets say ${side}`
}
