import { expect, test, type Page, type WebSocketRoute } from '@playwright/test'
import { mockApi } from '../perf/workload.mjs'

/**
 * Returning to the BTC Perp chart.
 *
 * - First open: about the last 120 candles, newest candle on screen.
 * - Left while following the newest candle: on return the newest candle is on
 *   screen with the same number of bars (zoom) and right offset, even after new
 *   candles arrived in between.
 * - Left while scrolled into history: the same time window comes back.
 * - A manual price range saved while following the newest candle is checked
 *   against the first fresh stream price: outside switches to autoscale, inside
 *   keeps it. A history window, or a chart the user touched first, keeps it.
 *
 * Candles are deterministic and served by a route stub whose newest candle moves
 * forward between loads, standing in for the time the user was away. The relay
 * socket is held open so the spec can send one fresh candle. Observability is
 * the app's own per-interval viewport capture (written on pointer-up and after
 * an autoscale switch), as in `right-drag-chart-scaling.spec.ts`.
 */

const PANEL = 'btc-perpetual-chart-return'
const VIEWPORT_KEY = '0xdeck-widget-market-chart-viewports'
const EDGE = 1_700_000_000
const INITIAL_BARS = 750
const PAGE_BARS = 500
const STEP: Record<string, number> = { '1m': 60, '5m': 300 }

type Range = { from: number; to: number }
type StoredViewport = {
  version: number
  visibleLogicalRange: Range
  visibleTimeRange: Range
  autoScale: boolean
  priceRange: Range | null
  scaleMargins: { top: number; bottom: number }
  rightOffset: number
}

function candleAt(index: number, interval: string) {
  const close = 30_000 + Math.sin(index / 17) * 400 + (index % 7) * 1.5
  return {
    symbol: 'BTCUSDT',
    interval,
    time: EDGE + index * STEP[interval],
    open: close - 12,
    high: close + 34,
    low: close - 34,
    close,
    volume: 10 + (Math.abs(index) % 13),
    closed: true,
  }
}

/** Candle index range [first, last] served for the current "now". */
function servedIndices(shift: number) {
  return { first: -INITIAL_BARS + shift, last: shift - 1 }
}

function lastCandleTime(shift: number, interval = '1m') {
  return EDGE + servedIndices(shift).last * STEP[interval]
}

type Market = { shift: number; sockets: WebSocketRoute[] }

async function openChart(
  page: Page,
  market: Market,
  options: { interval?: string; seed?: Record<string, StoredViewport> } = {},
) {
  const interval = options.interval ?? '1m'
  await page.addInitScript(
    ({ panel, viewportKey, interval: currentInterval, seed }) => {
      if (sessionStorage.getItem('viewport-return-seeded') === '1') return
      localStorage.clear()
      localStorage.setItem(
        '0xdeck-workspace',
        JSON.stringify({
          activePanels: [panel],
          layout: [{ i: panel, x: 0, y: 0, w: 36, h: 46, minW: 9, minH: 10 }],
          gridVersion: 3,
        }),
      )
      localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [panel]: currentInterval }))
      localStorage.setItem('0xdeck-widget-market-exchanges', JSON.stringify({ [panel]: 'binance' }))
      localStorage.setItem('0xdeck-widget-market-indicators', JSON.stringify({ [panel]: [] }))
      if (seed) localStorage.setItem(viewportKey, JSON.stringify({ [panel]: seed }))
      sessionStorage.setItem('viewport-return-seeded', '1')
    },
    { panel: PANEL, viewportKey: VIEWPORT_KEY, interval, seed: options.seed ?? null },
  )
  await mockApi(page, new Map())
  await page.routeWebSocket(/\/api\/ws\//, (socket) => {
    market.sockets.push(socket)
  })
  await page.route(
    (url) => url.pathname.includes('/klines/'),
    async (route) => {
      const url = new URL(route.request().url())
      const requested = url.searchParams.get('interval') ?? '1m'
      const step = STEP[requested] ?? 60
      const { first, last } = servedIndices(market.shift)
      let from = first
      let to = last
      if (url.pathname.endsWith('/history')) {
        const before = Number(url.searchParams.get('before'))
        to = Math.min(last, Math.round((before - EDGE) / step) - 1)
        from = to - PAGE_BARS + 1
      }
      const candles = []
      for (let index = from; index <= to; index += 1) candles.push(candleAt(index, requested))
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: { 'cache-control': 'no-store' },
        body: JSON.stringify({
          exchange: 'binance',
          symbol: 'BTCUSDT',
          interval: requested,
          candles,
          available_from: EDGE - 21_000 * step,
        }),
      })
    },
  )
  await page.goto('/')
  await waitForChart(page)
}

async function waitForChart(page: Page) {
  const chart = page.getByTestId('btc-perp-chart')
  await expect(chart).toBeVisible({ timeout: 30_000 })
  await expect(chart).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
  // One late layout pass after the restore (price scale width) settles first.
  await page.waitForTimeout(1_500)
}

async function readStored(page: Page, interval = '1m'): Promise<StoredViewport | null> {
  return page.evaluate(
    ([key, panel, currentInterval]) => {
      const raw = localStorage.getItem(key)
      if (!raw) return null
      return (JSON.parse(raw) as Record<string, Record<string, StoredViewport>>)[panel]?.[
        currentInterval
      ] ?? null
    },
    [VIEWPORT_KEY, PANEL, interval] as const,
  )
}

/** A synthetic pointer-up runs the app's own capture (250 ms debounce). */
async function capture(page: Page, interval = '1m'): Promise<StoredViewport> {
  await page.getByTestId('btc-perp-chart').dispatchEvent('pointerup')
  await page.waitForTimeout(400)
  const stored = await readStored(page, interval)
  if (!stored) throw new Error('viewport was not captured')
  return stored
}

const width = (range: Range) => range.to - range.from

function expectSameRange(actual: Range | null, expected: Range) {
  expect(actual).not.toBeNull()
  expect(Math.abs(actual!.from - expected.from)).toBeLessThan(1)
  expect(Math.abs(actual!.to - expected.to)).toBeLessThan(1)
}

function followingSeed(bars: number, rightOffset: number, shift: number, extra: Partial<StoredViewport> = {}): StoredViewport {
  const lastIndex = INITIAL_BARS - 1
  const to = lastIndex + rightOffset
  const lastTime = lastCandleTime(shift)
  return {
    version: 2,
    visibleLogicalRange: { from: to - bars, to },
    visibleTimeRange: { from: lastTime - (bars - rightOffset) * 60, to: lastTime },
    autoScale: true,
    priceRange: null,
    scaleMargins: { top: 0.1, bottom: 0.1 },
    rightOffset,
    ...extra,
  }
}

function historySeed(shift: number, extra: Partial<StoredViewport> = {}): StoredViewport {
  // Bars 400-500 of 750: the right edge is 249 bars before the newest candle.
  const firstTime = EDGE + servedIndices(shift).first * 60
  return {
    version: 2,
    visibleLogicalRange: { from: 400, to: 500 },
    visibleTimeRange: { from: firstTime + 400 * 60, to: firstTime + 500 * 60 },
    autoScale: true,
    priceRange: null,
    scaleMargins: { top: 0.1, bottom: 0.1 },
    rightOffset: -249,
    ...extra,
  }
}

function sendFreshCandle(market: Market, close: number) {
  const kline = market.sockets.find((socket) => decodeURIComponent(socket.url()).includes('kline'))
  if (!kline) throw new Error('kline socket not opened')
  kline.send(
    JSON.stringify({
      type: 'event',
      channel: decodeURIComponent(kline.url().split('/api/ws/')[1]),
      timestamp: new Date().toISOString(),
      payload: {
        ...candleAt(servedIndices(market.shift).last, '1m'),
        high: Math.max(close + 10, 30_500),
        low: Math.min(close - 10, 29_500),
        close,
        closed: false,
      },
    }),
  )
}

test.describe('returning to the BTC Perp chart', () => {
  test('E1: first open shows about the last 120 candles with the newest on screen', async ({ page }) => {
    const market: Market = { shift: 0, sockets: [] }
    await openChart(page, market)
    const stored = await capture(page)
    expect(Math.abs(width(stored.visibleLogicalRange) - 120)).toBeLessThanOrEqual(2)
    expect(stored.rightOffset).toBeGreaterThan(-1)
    expect(stored.visibleTimeRange.to).toBe(lastCandleTime(0))
  })

  test('E2: left while following, back two hours later: newest candle on screen, same zoom', async ({ page }) => {
    const market: Market = { shift: 0, sockets: [] }
    await openChart(page, market)
    const before = await capture(page)
    expect(before.rightOffset).toBeGreaterThan(-1)

    market.shift = 120
    await page.reload()
    await waitForChart(page)
    const after = await capture(page)
    expect(after.visibleTimeRange.to).toBe(lastCandleTime(120))
    expect(after.rightOffset).toBeGreaterThan(-1)
    expect(Math.abs(width(after.visibleLogicalRange) - width(before.visibleLogicalRange))).toBeLessThanOrEqual(1)
    expect(Math.abs(after.rightOffset - before.rightOffset)).toBeLessThanOrEqual(1)
  })

  test('E3: left while scrolled into history, back later: same time window', async ({ page }) => {
    const market: Market = { shift: 0, sockets: [] }
    await openChart(page, market)
    const chart = page.getByTestId('btc-perp-chart')
    const box = (await chart.boundingBox())!
    const y = box.y + box.height / 3
    await page.mouse.move(box.x + 100, y)
    await page.mouse.down()
    await page.mouse.move(box.x + 600, y, { steps: 10 })
    await page.mouse.up()
    await page.waitForTimeout(400)
    const before = (await readStored(page))!
    expect(before.rightOffset).toBeLessThan(-1)

    market.shift = 120
    await page.reload()
    await waitForChart(page)
    const after = await capture(page)
    expect(Math.abs(after.visibleTimeRange.from - before.visibleTimeRange.from)).toBeLessThanOrEqual(60)
    expect(Math.abs(after.visibleTimeRange.to - before.visibleTimeRange.to)).toBeLessThanOrEqual(60)
    expect(after.visibleTimeRange.to).toBeLessThan(lastCandleTime(120))
  })

  test('E4: a zoomed-out live view keeps its 300-bar width on return', async ({ page }) => {
    const market: Market = { shift: 120, sockets: [] }
    await openChart(page, market, { seed: { '1m': followingSeed(300, 8, 0) } })
    const after = await capture(page)
    expect(Math.abs(width(after.visibleLogicalRange) - 300)).toBeLessThanOrEqual(1)
    expect(after.visibleTimeRange.to).toBe(lastCandleTime(120))
  })

  test('E5: each interval keeps its own mode', async ({ page }) => {
    const market: Market = { shift: 120, sockets: [] }
    const history5m: StoredViewport = {
      ...historySeed(0),
      visibleTimeRange: {
        from: EDGE + (servedIndices(0).first + 400) * 300,
        to: EDGE + (servedIndices(0).first + 500) * 300,
      },
    }
    await openChart(page, market, {
      interval: '5m',
      seed: { '1m': followingSeed(120, 8, 0), '5m': history5m },
    })
    const fiveMinute = await capture(page, '5m')
    expect(Math.abs(fiveMinute.visibleTimeRange.from - history5m.visibleTimeRange.from)).toBeLessThanOrEqual(300)
    expect(fiveMinute.visibleTimeRange.to).toBeLessThan(lastCandleTime(120, '5m'))

    await page.evaluate(
      ([panel]) =>
        localStorage.setItem('0xdeck-widget-market-intervals', JSON.stringify({ [panel]: '1m' })),
      [PANEL] as const,
    )
    await page.reload()
    await waitForChart(page)
    const oneMinute = await capture(page, '1m')
    expect(oneMinute.visibleTimeRange.to).toBe(lastCandleTime(120))
  })

  test.describe('manual price range on return', () => {
    const manual = { autoScale: false, priceRange: { from: 29_000, to: 31_000 } }

    test('P1: following, fresh price outside the range switches to autoscale after that price', async ({ page }) => {
      const market: Market = { shift: 120, sockets: [] }
      await openChart(page, market, { seed: { '1m': followingSeed(120, 8, 0, manual) } })
      // No decision before the first fresh price: the stored range is still manual.
      expect((await readStored(page))?.autoScale).toBe(false)
      sendFreshCandle(market, 35_000)
      await expect.poll(async () => (await readStored(page))?.autoScale, { timeout: 5_000 }).toBe(true)
    })

    test('P2: following, fresh price inside the range keeps the manual range', async ({ page }) => {
      const market: Market = { shift: 120, sockets: [] }
      await openChart(page, market, { seed: { '1m': followingSeed(120, 8, 0, manual) } })
      sendFreshCandle(market, 30_200)
      await page.waitForTimeout(600)
      const stored = await capture(page)
      expect(stored.autoScale).toBe(false)
      expectSameRange(stored.priceRange, manual.priceRange)
    })

    test('P3: scrolled into history, fresh price outside the range keeps the manual range', async ({ page }) => {
      const market: Market = { shift: 120, sockets: [] }
      await openChart(page, market, { seed: { '1m': historySeed(0, manual) } })
      sendFreshCandle(market, 35_000)
      await page.waitForTimeout(600)
      const stored = await capture(page)
      expect(stored.autoScale).toBe(false)
      expectSameRange(stored.priceRange, manual.priceRange)
    })

    test('P4: following, but the user touched the chart before the first price: manual range stays', async ({ page }) => {
      const market: Market = { shift: 120, sockets: [] }
      await openChart(page, market, { seed: { '1m': followingSeed(120, 8, 0, manual) } })
      await capture(page)
      sendFreshCandle(market, 35_000)
      await page.waitForTimeout(600)
      expect((await readStored(page))?.autoScale).toBe(false)
    })
  })
})
