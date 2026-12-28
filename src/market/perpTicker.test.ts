import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createPerpTickerStream,
  fetchPriceHistory,
  parsePerpTicker,
  parsePerpTickerChannel,
  perpTickerChannel,
} from './perpTicker.ts'

const lighter = (stats: object) => JSON.stringify({ type: 'update/market_stats', market_stats: stats })
const hyperliquid = (ctx: object, coin = 'BTC') =>
  JSON.stringify({ channel: 'activeAssetCtx', data: { coin, ctx } })

test('every exchange is read into the same price and 24h change', () => {
  assert.deepEqual(
    parsePerpTicker('binance', '{"e":"24hrTicker","s":"BTCUSDT","P":"-2.515","c":"48564.00"}'),
    { price: 48564, changePercent: -2.515 },
  )
  assert.deepEqual(
    parsePerpTicker('lighter', lighter({ market_id: 1, last_trade_price: '48566.4', daily_price_change: -2.72 })),
    { price: 48566.4, changePercent: -2.72 },
  )
  assert.deepEqual(parsePerpTicker('hyperliquid', hyperliquid({ markPx: '110', prevDayPx: '88' })), {
    price: 110,
    changePercent: 25,
  })
})

test('replies, other markets and broken values are not a price', () => {
  assert.equal(parsePerpTicker('binance', 'not json'), null)
  assert.equal(parsePerpTicker('binance', 'null'), null)
  assert.equal(parsePerpTicker('binance', '{"e":"24hrTicker","s":"ETHUSDT","P":"1","c":"2"}'), null)
  assert.equal(parsePerpTicker('lighter', '{"type":"connected"}'), null)
  assert.equal(parsePerpTicker('lighter', lighter({ market_id: 0, last_trade_price: '1', daily_price_change: 1 })), null)
  assert.equal(parsePerpTicker('lighter', lighter({ market_id: 1, last_trade_price: '', daily_price_change: 1 })), null)
  assert.equal(parsePerpTicker('hyperliquid', '{"channel":"subscriptionResponse","data":{}}'), null)
  assert.equal(parsePerpTicker('hyperliquid', hyperliquid({ markPx: '1', prevDayPx: '1' }, 'ETH')), null)
  assert.equal(parsePerpTicker('hyperliquid', hyperliquid({ markPx: '1', prevDayPx: '0' })), null)
})

test('a channel names its exchange', () => {
  assert.equal(parsePerpTickerChannel(perpTickerChannel('lighter')), 'lighter')
  assert.equal(parsePerpTickerChannel('kraken.btc.ticker'), null)
  assert.equal(parsePerpTickerChannel('binance.usdm.btcusdt.kline.1m'), null)
})

test('the stream subscribes and delivers prices only', () => {
  const listeners = new Map<string, (event: { data?: string }) => void>()
  const sent: string[] = []
  const socket = {
    addEventListener: (type: string, listener: (event: { data?: string }) => void) =>
      listeners.set(type, listener),
    send: (message: string) => sent.push(message),
    close: () => {},
  }
  const received: unknown[] = []
  const client = createPerpTickerStream({
    channel: perpTickerChannel('lighter'),
    exchange: 'lighter',
    onMessage: (message) => received.push(message.type === 'event' && message.payload),
    createSocket: () => socket as unknown as WebSocket,
  })
  client.connect()
  listeners.get('open')!({})
  listeners.get('message')!({ data: '{"type":"connected"}' })
  listeners.get('message')!({
    data: lighter({ market_id: 1, last_trade_price: '5', daily_price_change: 1 }),
  })
  client.disconnect()
  assert.deepEqual(sent, ['{"type":"subscribe","channel":"market_stats/1"}'])
  assert.deepEqual(received, [{ price: 5, changePercent: 1 }])
})

test('Lighter history holds finished minutes at their closing time', async () => {
  const candles = { c: [{ t: 0, c: 10 }, { t: 60_000, c: 11 }, { t: 120_000, c: 12 }] }
  const deps = { now: () => 150_000, fetchImpl: async () => Response.json(candles) }
  assert.deepEqual(await fetchPriceHistory('lighter', 3600, deps), [
    { time: 60, value: 10 },
    { time: 120, value: 11 },
  ])
})

test('a malformed or failed Lighter history is an error', async () => {
  const read = (response: Response) =>
    fetchPriceHistory('lighter', 3600, { fetchImpl: async () => response })
  await assert.rejects(read(Response.json({})), /Lighter market data response was invalid/)
  await assert.rejects(read(Response.json({ c: [null] })), /invalid/)
  await assert.rejects(read(new Response('', { status: 429 })), /rate limit/)
})
