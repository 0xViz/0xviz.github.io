/**
 * Where chart candles, volume profiles and Hyperliquid fills come from.
 *
 * `direct` (default, and the only mode a static host can use): the browser
 * talks to the exchanges' public REST and WebSocket endpoints itself.
 *
 * `relay`: the original FastAPI `/api` routes. Kept for the Playwright and perf
 * suites, whose deterministic candles are mocked at the `/api` boundary. Opt in
 * with `VITE_MARKET_DATA_SOURCE=relay`.
 */
export type MarketDataSource = 'direct' | 'relay'

// `env` is undefined when Node's test runner loads this module without Vite.
export const MARKET_DATA_SOURCE: MarketDataSource =
  import.meta.env?.VITE_MARKET_DATA_SOURCE === 'relay' ? 'relay' : 'direct'
