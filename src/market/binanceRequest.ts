/** The only way the app asks Binance's futures API, which counts and limits every request. */
import {
  binanceRefusal,
  binanceRequestGate,
  type BinanceBudget,
  type BinanceRequestGate,
} from './binanceRequestGate.ts'
import {
  MarketRefusedError,
  requestMarketRows,
  type DirectMarketDeps,
} from './directMarketRequest.ts'

export type BinanceRequestDeps = DirectMarketDeps & { gate?: BinanceRequestGate }

export async function requestBinanceRows(
  url: string,
  { weight, budget }: { weight: number; budget: BinanceBudget },
  deps: BinanceRequestDeps,
): Promise<unknown[]> {
  // A test with its own exchange has its own limit, or none.
  const gate = deps.gate ?? (deps.fetchImpl ? null : binanceRequestGate)
  await gate?.acquire(weight, budget, deps.signal)
  try {
    return await requestMarketRows('Binance', url, {}, deps)
  } catch (error) {
    if (!gate || !(error instanceof MarketRefusedError) || !error.isRateLimit) throw error
    throw binanceRefusal(gate.block(error.retryAt))
  }
}
