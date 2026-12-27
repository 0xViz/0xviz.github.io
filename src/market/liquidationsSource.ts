/**
 * Where stored Binance liquidations are read from.
 *
 * Binance has no public liquidation history, so even in `direct` mode past
 * events come from a server that records them: the 0xDeck host publishes exactly
 * `liquidations/history` and `liquidations/buckets` as read-only, password-free
 * GET routes. New events come straight from Binance (`liquidationsDirect.ts`).
 */
import { API_BASE } from '../api/apiBase.ts'
import { MARKET_DATA_SOURCE } from '../api/marketDataSource.ts'

export const LIQUIDATIONS_API_BASE =
  MARKET_DATA_SOURCE === 'direct' ? 'https://deck.72-61-140-74.sslip.io/api' : API_BASE
