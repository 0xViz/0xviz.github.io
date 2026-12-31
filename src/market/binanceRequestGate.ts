/**
 * Keeps this browser below Binance's request limit, over all tabs and across reloads.
 *
 * Binance counts 2400 request weight per minute for one internet address, refuses what goes beyond
 * it, and bans an address that goes on asking, for longer each time. Its counter cannot be read from
 * a web page, so what was spent is remembered here. While Binance refuses, nothing is sent at all.
 */
import { writeStorage } from '../lib/browserStorage.ts'
import { MarketRefusedError } from './directMarketRequest.ts'

export const BINANCE_GATE_KEY = '0xdeck-binance-requests'

const WINDOW_MS = 60_000
/**
 * What may be spent per minute. The detail of the 15min Binary line can wait, so it stops long
 * before the candles, without which a chart shows nothing. The rest is left to other programs and
 * browsers on the same address.
 */
const BUDGETS = { candles: 1800, detail: 600 } as const
/** Without a time in the answer: the limit counts by the minute. */
const DEFAULT_BLOCK_MS = 60_000
/** A longer ban is asked about again after this time: the address may have changed. */
const MAX_BLOCK_MS = 10 * 60_000
const MIN_WAIT_MS = 250

export type BinanceBudget = keyof typeof BUDGETS
type GateState = { blockedUntil: number; spent: [at: number, weight: number][] }

export type BinanceRequestGate = {
  /** Waits until there is room for a request; throws while Binance refuses. */
  acquire(weight: number, budget: BinanceBudget, signal?: AbortSignal): Promise<void>
  /** Binance refused, until `until` if it said so. Returns when to ask again. */
  block(until?: number): number
}

type GateDeps = {
  now?: () => number
  read?: () => string | null
  write?: (value: string) => void
  sleep?: (ms: number) => Promise<void>
}

function parseState(value: string | null, now: number): GateState {
  let saved: Partial<Record<keyof GateState, unknown>> | null = null
  try {
    saved = JSON.parse(value ?? 'null')
  } catch {
    // Starts again below.
  }
  const until = Number(saved?.blockedUntil)
  const spent = Array.isArray(saved?.spent) ? (saved.spent as unknown[]) : []
  return {
    // Also right after the clock was set back.
    blockedUntil: until > now && until <= now + MAX_BLOCK_MS ? until : 0,
    spent: spent.filter(
      (entry): entry is [number, number] =>
        Array.isArray(entry) &&
        typeof entry[0] === 'number' && entry[0] > now - WINDOW_MS && entry[0] <= now &&
        typeof entry[1] === 'number' && entry[1] > 0,
    ),
  }
}

function readSaved(): string | null {
  try {
    return globalThis.localStorage.getItem(BINANCE_GATE_KEY)
  } catch {
    return null
  }
}

const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

export function binanceRefusal(until: number): MarketRefusedError {
  return new MarketRefusedError(
    `Binance rate limit reached. It answers again at about ${timeFormat.format(until)}.`,
    until,
  )
}

export function createBinanceRequestGate({
  now = Date.now,
  read = readSaved,
  write = (value) => writeStorage(BINANCE_GATE_KEY, value),
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}: GateDeps = {}): BinanceRequestGate {
  /** Stands in where the browser stores nothing. */
  let memory: string | null = null
  const load = () => parseState(read() ?? memory, now())
  const save = (state: GateState) => {
    memory = JSON.stringify(state)
    write(memory)
  }
  return {
    async acquire(weight, budget, signal) {
      for (;;) {
        signal?.throwIfAborted()
        const state = load()
        if (state.blockedUntil > 0) throw binanceRefusal(state.blockedUntil)
        const used = state.spent.reduce((sum, [, spent]) => sum + spent, 0)
        // Nothing is awaited between reading and saving, so no request is missed in between.
        if (used + weight <= BUDGETS[budget] || state.spent.length === 0) {
          save({ ...state, spent: [...state.spent, [now(), weight]] })
          return
        }
        await sleep(Math.max(MIN_WAIT_MS, state.spent[0][0] + WINDOW_MS - now()))
      }
    },
    block(until) {
      const state = load()
      const wanted = until && until > now() ? until : now() + DEFAULT_BLOCK_MS
      const blockedUntil = Math.max(state.blockedUntil, Math.min(wanted, now() + MAX_BLOCK_MS))
      save({ ...state, blockedUntil })
      return blockedUntil
    },
  }
}

export const binanceRequestGate = createBinanceRequestGate()
