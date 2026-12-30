import assert from 'node:assert/strict'
import test from 'node:test'
import {
  binaryQuotesChannel,
  createHyperliquidQuoteParser,
  pairCost,
  parseBinaryQuotesChannel,
  parseHyperliquidMarkets,
  parseHyperliquidVolume,
  parseLighterMarket,
  parseLighterQuote,
  parseLighterTarget,
} from './binaryMarkets.ts'

const END = Date.UTC(2026, 11, 30, 21) / 1000
const chainlink = (note: string, target: string, time = '20261230-2100') =>
  `feed:https://data.chain.link/streams/btc-usd-twap-60s-streams|instrument:BTC/USD|priceDescription:BTC/USD (${note})|seconds:60|shortName:BTC|threshold:${target}|time:${time}`
const vwap = (length: string, target: string) =>
  `perp:BTC|priceDescription:1s VWAP (size weighted; carry; ${length}) https://outfox.trade/explorer/?perp=BTC|seconds:60|threshold:${target}|time:20261230-2100`
const mark = (target: string, coin = 'BTC') =>
  `perp:${coin}|priceDescription:${coin}-USDC perp mark|seconds:60|threshold:${target}|time:20261230-2100`
const outcomes = (...rows: [number, string, string][]) => ({
  outcomes: rows.map(([outcome, venue, description]) => ({ outcome, venue, description })),
})

test('the three 15-minute series are told apart from the other Hyperliquid markets', () => {
  const meta = outcomes(
    [1, 'fox', chainlink('5-minute round; fixed early target', '48001.5')],
    [2, 'fox', chainlink('fixed early target', '48156.19')],
    [3, 'fox', chainlink('fixed early target', '48100', '20261230-2045')],
    [4, 'fox', vwap('1d', '47900')],
    [5, 'fox', vwap('15m', '48200')],
    [6, 'out', mark('48500')],
    [7, 'out', mark('48189')],
    [8, 'out', mark('48000')],
    [9, 'out', mark('65', 'HYPE')],
    [10, 'skew', mark('48190')],
  )
  assert.deepEqual(parseHyperliquidMarkets(meta, END), [
    { series: 'outfox-chainlink', market: 2, target: 48156.19 },
    { series: 'outfox-perp', market: 5, target: 48200 },
    { series: 'outcome-mark', market: 7, target: 48189 },
  ])
})

test('daily markets are not taken for a round that is not open yet', () => {
  assert.deepEqual(parseHyperliquidMarkets(outcomes([1, 'out', mark('48500')], [2, 'out', mark('48000')]), END), [])
  assert.deepEqual(parseHyperliquidMarkets(null, END), [])
})

test('a Yes price also comes from the No book', () => {
  const parse = createHyperliquidQuoteParser()
  const book = (coin: string, bid: string | null, ask: string | null) => {
    const side = (px: string | null) => (px ? [{ px, sz: '1', n: 1 }, { px: '0.5', sz: '1', n: 1 }] : [])
    const quote = parse(JSON.stringify({ channel: 'l2Book', data: { coin, time: 5, levels: [side(bid), side(ask)] } }))
    return quote && [quote.market, Math.round(quote.bid * 10) / 10, Math.round(quote.ask * 10) / 10]
  }
  // Half of the price would be missing before the No book is known.
  assert.equal(book('#70', '0.6', null), null)
  assert.deepEqual(book('#71', '0.34', null), [7, 60, 66])
  assert.deepEqual(book('#71', '0.34', '0.38'), [7, 62, 66])
  assert.equal(book('#80', '0.1', '0.2'), null)
  assert.deepEqual(book('#81', null, null), [8, 10, 20])
  assert.equal(book('BTC', '1', '2'), null)
  const best = (time: number, px: string) =>
    parse(JSON.stringify({ channel: 'bbo', data: { coin: '#81', time, bbo: [{ px, sz: '1', n: 1 }, null] } }))
  assert.equal(best(4, '0.9'), null)
  assert.equal(Math.round(best(6, '0.85')!.ask), 15)
  for (const data of ['null', 'x', '{"channel":"pong"}']) assert.equal(parse(data), null)
})

test('Up and Down together cost 100¢ plus the spread, or less when the books disagree', () => {
  assert.equal(pairCost({ bid: 94, ask: 100.9 }), 106.9)
  assert.equal(pairCost({ bid: 98, ask: 98 }), 100)
  const parse = createHyperliquidQuoteParser()
  const bid = (coin: string, px: string) =>
    parse(JSON.stringify({ channel: 'l2Book', data: { coin, time: 1, levels: [[{ px }], []] } }))
  bid('#70', '0.55')
  assert.equal(pairCost(bid('#71', '0.47')!), 98)
})

test('Lighter: market, target and prices', () => {
  const events = { events: [{ start_at: 900_000, order_books: [{ market_id: 5 }] }] }
  assert.equal(parseLighterMarket(events, 900), 5)
  assert.equal(parseLighterMarket(events, 1800), null)
  const candles = { candles: [{ timestamp: 899, close: '1' }, { timestamp: 900, close: '48156.19' }] }
  assert.equal(parseLighterTarget(candles, 900), 48156.19)
  assert.equal(parseLighterTarget({ candles: [] }, 900), null)
  const stats = (best_bid_price: string, best_ask_price: string) =>
    parseLighterQuote(JSON.stringify({ bo_market_stats: { market_id: 5, best_bid_price, best_ask_price } }))
  assert.deepEqual(stats('0.25', '0.5'), { market: 5, bid: 25, ask: 50 })
  assert.deepEqual(stats('', ''), { market: 5, bid: 0, ask: 100 })
  const traded = { market_id: 5, best_bid_price: '0.25', best_ask_price: '0.5', lifetime_base_token_volume: 12.5 }
  assert.deepEqual(parseLighterQuote(JSON.stringify({ bo_market_stats: traded })), { market: 5, bid: 25, ask: 50, volume: 12.5 })
  assert.equal(parseLighterQuote('{"type":"pong"}'), null)
})

test('Hyperliquid volume counts every trade once', () => {
  const read = (coin: string, dayBaseVlm?: string) =>
    parseHyperliquidVolume(JSON.stringify({ channel: 'activeSpotAssetCtx', data: { coin, ctx: { dayBaseVlm } } }))
  assert.deepEqual(read('#938510', '504.0'), { market: 93851, volume: 504 })
  assert.deepEqual(read('#70', '0'), { market: 7, volume: 0 })
  assert.equal(read('#71', '504.0'), null)
  assert.equal(read('#70'), null)
  assert.equal(read('BTC', '1'), null)
  assert.equal(parseHyperliquidVolume('{"channel":"pong"}'), null)
})

test('the channel carries the venue and its markets', () => {
  const channel = binaryQuotesChannel('hyperliquid', [7, 8])
  assert.deepEqual(parseBinaryQuotesChannel(channel), { venue: 'hyperliquid', markets: [7, 8] })
  assert.equal(parseBinaryQuotesChannel('hyperliquid.btc.ticker'), null)
})
