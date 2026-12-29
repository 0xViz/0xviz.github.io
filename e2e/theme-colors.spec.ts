import { expect, test, type Page } from '@playwright/test'

/**
 * Every theme remembers its own candle, indicator and drawing colors. Switching themes recolors
 * the mounted chart and going back shows exactly what was there before.
 */
const PANEL = 'btc-perpetual-chart-themes1'
const INTERVAL = '15m'
const BAR = 15 * 60
const NOW = 1_795_000_000 - (1_795_000_000 % BAR)
const at = (barsAgo: number) => NOW - barsAgo * BAR

function candles() {
  return Array.from({ length: 300 }, (_, index) => {
    const close = 80_000 + Math.round(Math.sin(index / 9) * 200)
    const open = close - (index % 2 === 0 ? 30 : -30)
    return {
      symbol: 'BTCUSDT',
      interval: INTERVAL,
      time: at(299 - index),
      open,
      high: Math.max(open, close) + 20,
      low: Math.min(open, close) - 20,
      close,
      volume: 10,
      closed: true,
    }
  })
}

/** RSI fades its line inside the neutral band, so it is checked by the whole picture. */
const CREAM_RSI = '#00aa22'
/** Colors saved for Cream; each one is used by a single object. */
const CREAM = {
  ema: '#aa0011',
  line: '#1133ff',
  box: '#ff00cc',
  anchored: '#00b8c8',
  rolling: '#ff7700',
  distance: '#7700ff',
}
/** The same objects before Cream was edited; EMA and RSI have the default colors. */
const START = { line: '#31a1f1', box: '#c1c131' }

const line = (color?: string) => ({
  id: 'line-a',
  timeA: at(40),
  priceA: 80_300,
  timeB: at(2),
  priceB: 80_300,
  displaySequence: 1,
  lineWidth: 3,
  strokeColor: color,
  strokeOpacity: 100,
})
const box = (color?: string) => ({
  id: 'rect-a',
  fromTime: at(40),
  toTime: at(25),
  lowPrice: 79_700,
  highPrice: 79_760,
  displaySequence: 1,
  fillColor: color,
  fillOpacity: 100,
})

/** `start` holds the colors every other theme shows, as the first Cream edit stored them. */
const SETTINGS: Record<string, { record: unknown; start: unknown; cream: unknown }> = {
  '0xdeck-widget-market-indicator-presentation': {
    record: { 'triple-ema': { lineWidth: 2 }, rsi: { lineWidth: 2 } },
    start: {},
    cream: {
      'triple-ema': { color: CREAM.ema, opacity: 100 },
      rsi: { color: CREAM_RSI, opacity: 100 },
    },
  },
  '0xdeck-widget-line-instances': {
    record: [line(START.line)],
    start: [['line-a', { strokeColor: START.line, strokeOpacity: 100 }]],
    cream: [['line-a', { strokeColor: CREAM.line, strokeOpacity: 100 }]],
  },
  '0xdeck-widget-rectangle-instances': {
    record: [box(START.box)],
    start: [['rect-a', { fillColor: START.box, fillOpacity: 100 }]],
    cream: [['rect-a', { fillColor: CREAM.box, fillOpacity: 100 }]],
  },
  '0xdeck-widget-anchored-vwap-instances': {
    record: [
      { id: 'avwap-a', anchorTime: at(35), displaySequence: 1, settings: { vwapLine: { lineWidth: 3 } } },
    ],
    start: [],
    cream: [['avwap-a', { settings: { vwapLine: { lineColor: CREAM.anchored, lineOpacity: 100 } } }]],
  },
  '0xdeck-widget-rolling-vwap-instances': {
    record: [{ id: 'rvwap-a', enabled: true, displaySequence: 1, settings: { lineWidth: 3 } }],
    start: [],
    cream: [['rvwap-a', { settings: { lineColor: CREAM.rolling, lineOpacity: 100 } }]],
  },
  '0xdeck-widget-rolling-vwap-distance-settings': {
    record: { upperLevelPercent: 5, lowerLevelPercent: -5, lineWidth: 3 },
    start: {},
    cream: { lineColor: CREAM.distance, lineOpacity: 100 },
  },
}

async function openChart(page: Page, seed: Record<string, unknown> = {}, indicators: string[] = []) {
  await page.routeWebSocket(/\/api\/ws\//, () => {})
  await page.route(
    (url) => url.pathname.startsWith('/api/') && !url.pathname.endsWith('/volume-profile'),
    (route) =>
      route.request().url().includes('/klines')
        ? route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({
              exchange: 'binance',
              symbol: 'BTCUSDT',
              interval: INTERVAL,
              candles: route.request().url().includes('/history') ? [] : candles(),
              available_from: null,
            }),
          })
        : route.fulfill({ status: 503, body: 'not mocked' }),
  )
  await page.addInitScript(
    (entries) => {
      for (const [key, value] of Object.entries(entries)) {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(value))
      }
    },
    {
      '0xdeck-workspace': {
        version: 2,
        activeWorkspaceId: 'ws',
        workspaces: [
          {
            id: 'ws',
            activePanels: [PANEL],
            layout: [{ i: PANEL, x: 0, y: 0, w: 36, h: 44 }],
            gridVersion: 3,
          },
        ],
      },
      '0xdeck-widget-market-intervals': { [PANEL]: INTERVAL },
      '0xdeck-widget-market-indicators': { [PANEL]: indicators },
      ...seed,
    },
  )
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto('/')
  await waitForChart(page)
}

const chart = (page: Page) => page.locator(`[data-panel-id="${PANEL}"]`)

async function waitForChart(page: Page) {
  await expect(chart(page)).toHaveAttribute('aria-hidden', 'false', { timeout: 30_000 })
  await page.waitForTimeout(800)
}

async function selectTheme(page: Page, label: string) {
  await page.getByRole('button', { name: 'Choose theme' }).click()
  await page.getByRole('menuitemradio', { name: label }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', label.toLowerCase())
  await expect(page.getByRole('menu')).toHaveCount(0)
}

async function chartImage(page: Page) {
  await page.mouse.move(1435, 995)
  await page.waitForTimeout(500)
  return chart(page).screenshot()
}

/** Pixels that visibly differ; repaints can round an antialiased pixel by one level. */
async function changedPixels(page: Page, before: Buffer, after: Buffer) {
  return page.evaluate(
    async (images) => {
      const [a, b] = await Promise.all(
        images.map(async (base64) => {
          const picture = new Image()
          picture.src = `data:image/png;base64,${base64}`
          await picture.decode()
          const canvas = document.createElement('canvas')
          canvas.width = picture.width
          canvas.height = picture.height
          const context = canvas.getContext('2d')!
          context.drawImage(picture, 0, 0)
          return context.getImageData(0, 0, canvas.width, canvas.height).data
        }),
      )
      let changed = 0
      for (let i = 0; i < a.length; i += 4) {
        if ([0, 1, 2].some((c) => Math.abs(a[i + c] - b[i + c]) > 4)) changed += 1
      }
      return changed
    },
    [before.toString('base64'), after.toString('base64')],
  )
}

/** Pixels of every named color in the image. */
async function countColors(page: Page, image: Buffer, colors: Record<string, string>) {
  return page.evaluate(
    async ({ base64, wanted }) => {
      const picture = new Image()
      picture.src = `data:image/png;base64,${base64}`
      await picture.decode()
      const canvas = document.createElement('canvas')
      canvas.width = picture.width
      canvas.height = picture.height
      const context = canvas.getContext('2d')!
      context.drawImage(picture, 0, 0)
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
      return Object.fromEntries(
        Object.entries(wanted).map(([name, hex]) => {
          const rgb = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16))
          let count = 0
          for (let i = 0; i < data.length; i += 4) {
            if (rgb.every((value, channel) => Math.abs(data[i + channel] - value) <= 2)) count += 1
          }
          return [name, count]
        }),
      )
    },
    { base64: image.toString('base64'), wanted: colors },
  )
}

test('a chart opens at its final width, so its candles stand where they stood before a reload', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const widths = new Set<number>()
    Object.assign(window, { chartWidths: widths })
    const read = () => {
      const width = document.querySelector('[data-panel-id] table')?.clientWidth
      if (width) widths.add(width)
      requestAnimationFrame(read)
    }
    requestAnimationFrame(read)
  })
  await openChart(page)
  const widths = () =>
    page.evaluate(() => [...(window as unknown as { chartWidths: Set<number> }).chartWidths])
  const first = await widths()
  expect(first).toHaveLength(1)
  await page.reload()
  await waitForChart(page)
  expect(await widths()).toEqual(first)
})

test('a theme switch shows the colors of that theme on every object', async ({ page }) => {
  const seed: Record<string, unknown> = {
    '0xdeck-widget-theme-colors': {
      [PANEL]: Object.fromEntries(
        Object.entries(SETTINGS).map(([key, { start, cream }]) => [key, { '*': start, cream }]),
      ),
    },
  }
  for (const [key, { record }] of Object.entries(SETTINGS)) seed[key] = { [PANEL]: record }
  await openChart(page, seed, ['triple-ema', 'rsi', 'rolling-vwap-distance'])

  const expectColors = async (image: Buffer, colors: Record<string, string>, shown: boolean) => {
    for (const [name, count] of Object.entries(await countColors(page, image, colors))) {
      if (shown) expect(count, `${name} is painted`).toBeGreaterThan(20)
      else expect(count, `${name} is not painted`).toBe(0)
    }
  }

  // Only Cream was edited, so Neutral has the starting colors.
  const before = await chartImage(page)
  await expectColors(before, START, true)
  await expectColors(before, CREAM, false)

  await selectTheme(page, 'Cream')
  const cream = await chartImage(page)
  await expectColors(cream, CREAM, true)
  await expectColors(cream, START, false)

  await page.reload()
  await waitForChart(page)
  await expectColors(await chartImage(page), CREAM, true)

  await selectTheme(page, 'Neutral')
  const after = await chartImage(page)
  await expectColors(after, START, true)
  await expectColors(after, CREAM, false)
  expect(await changedPixels(page, before, after)).toBe(0)
})

test('line widths and styles belong to the theme they were made in', async ({ page }) => {
  const thick = { lineWidth: 4, lineStyle: 'dotted' }
  const look: Record<string, unknown> = {
    '0xdeck-widget-market-indicator-presentation': { 'triple-ema': thick, rsi: thick },
    '0xdeck-widget-line-instances': [
      ['line-a', { strokeColor: START.line, strokeOpacity: 100, ...thick }],
    ],
    '0xdeck-widget-anchored-vwap-instances': [['avwap-a', { settings: { vwapLine: thick } }]],
    '0xdeck-widget-rolling-vwap-instances': [['rvwap-a', { settings: thick }]],
    '0xdeck-widget-rolling-vwap-distance-settings': thick,
  }
  // What the first edit stored for the other themes: only the line has a look of its own.
  const start = (key: string) =>
    key === '0xdeck-widget-line-instances'
      ? [['line-a', { strokeColor: START.line, strokeOpacity: 100, lineWidth: 1 }]]
      : {}
  const seed: Record<string, unknown> = {
    '0xdeck-widget-theme-colors': {
      [PANEL]: Object.fromEntries(
        Object.entries(look).map(([key, olive]) => [
          key,
          { '*': start(key), olive, lineLook: true },
        ]),
      ),
    },
    '0xdeck-widget-line-instances': {
      [PANEL]: [{ ...line(START.line), lineWidth: 1 }],
    },
    '0xdeck-widget-anchored-vwap-instances': {
      [PANEL]: [{ id: 'avwap-a', anchorTime: at(35), displaySequence: 1, settings: {} }],
    },
    '0xdeck-widget-rolling-vwap-instances': {
      [PANEL]: [{ id: 'rvwap-a', enabled: true, displaySequence: 1, settings: {} }],
    },
  }
  await openChart(page, seed, ['triple-ema', 'rsi', 'rolling-vwap-distance'])
  const before = await chartImage(page)

  // The mounted chart changes in place to exactly what a fresh load of that theme shows.
  await selectTheme(page, 'Olive')
  const olive = await chartImage(page)
  await page.reload()
  await waitForChart(page)
  expect(await changedPixels(page, olive, await chartImage(page))).toBe(0)

  await selectTheme(page, 'Neutral')
  expect(await changedPixels(page, before, await chartImage(page))).toBe(0)
})

test('an edit stays in the theme it was made in', async ({ page }) => {
  await openChart(page, { '0xdeck-widget-line-instances': { [PANEL]: [line(START.line)] } }, [
    'triple-ema',
  ])
  const before = await chartImage(page)

  await selectTheme(page, 'Cream')
  await page.locator(`#${PANEL}-chart-settings`).click()
  await page.getByRole('menuitem', { name: 'Candle colors' }).click()
  const candleDialog = page.getByRole('dialog', { name: 'Candle colors' })
  await page.locator('#candle-part-body-rising').click()
  await page.locator('[data-slot="popover-content"]').getByRole('gridcell', { name: 'Red base' }).click()
  await page.keyboard.press('Escape')
  await page.locator('#candle-part-wick-visible').uncheck()
  await candleDialog.getByRole('button', { name: 'Save' }).click()
  await expect(candleDialog).toHaveCount(0)

  await page.getByRole('button', { name: 'Indicators' }).click()
  await page.getByRole('menuitem', { name: /3 EMA settings/ }).click()
  const emaDialog = page.getByRole('dialog').first()
  await emaDialog.getByRole('button', { name: /color/i }).first().click()
  await page.locator('[data-slot="popover-content"]').getByRole('gridcell', { name: 'Red base' }).click()
  await page.getByRole('radio', { name: 'Dot' }).click()
  await page.keyboard.press('Escape')
  await emaDialog.getByRole('button', { name: 'Save' }).click()
  await expect(emaDialog).toHaveCount(0)

  const rising = 'data-candle-rising-color'
  await expect(chart(page)).toHaveAttribute(rising, '#D15F5B')
  await expect(chart(page)).toHaveAttribute('data-candle-wick-visible', 'false')
  const cream = await chartImage(page)

  // Neutral looks exactly like before the Cream edits, and Cream like after them.
  await selectTheme(page, 'Neutral')
  await expect(chart(page)).toHaveAttribute(rising, '#DBDBDB')
  await expect(chart(page)).toHaveAttribute('data-candle-wick-visible', 'true')
  expect(await changedPixels(page, before, await chartImage(page))).toBe(0)
  await selectTheme(page, 'Cream')
  await expect(chart(page)).toHaveAttribute(rising, '#D15F5B')
  expect(await changedPixels(page, cream, await chartImage(page))).toBe(0)

  await page.reload()
  await waitForChart(page)
  await expect(chart(page)).toHaveAttribute(rising, '#D15F5B')
})

test('a chart made in a dark theme has the default colors of Cream in Cream, and back', async ({
  page,
}) => {
  const candleLook = (rising: string, falling: string) => ({
    body: { visible: true, rising, falling, opacity: 100 },
    border: { visible: false, rising, falling, opacity: 100 },
    wick: { visible: true, rising, falling, opacity: 100 },
  })
  const drawings = {
    '0xdeck-widget-line-instances': [{ ...line(), strokeOpacity: undefined }],
    '0xdeck-widget-rectangle-instances': [box()],
    '0xdeck-widget-anchored-vwap-instances': [
      { id: 'avwap-a', anchorTime: at(35), displaySequence: 1, settings: { vwapLine: { lineWidth: 3 } } },
    ],
    '0xdeck-widget-rolling-vwap-instances': [
      // Saved with every default written out, as the settings dialog does.
      { id: 'rvwap-a', enabled: true, displaySequence: 1, settings: { lineWidth: 3, lineColor: '#D4D4D4' } },
    ],
    '0xdeck-widget-fixed-range-vp-instances': [
      {
        id: 'frvp-a',
        fromTime: at(80),
        toTime: at(50),
        selectionInterval: INTERVAL,
        rowCount: 24,
        valueAreaPercent: 70,
        enabled: true,
        displaySequence: 1,
      },
    ],
  }
  const seed: Record<string, unknown> = {
    // Edited in Black once, which stored the defaults for every other theme.
    '0xdeck-widget-candle-colors': { [PANEL]: candleLook('#FF00CC', '#808080') },
    '0xdeck-widget-theme-colors': {
      [PANEL]: {
        '0xdeck-widget-candle-colors': {
          '*': candleLook('#DBDBDB', '#808080'),
          black: candleLook('#FF00CC', '#808080'),
          savedIn: 'black',
          lineLook: true,
        },
      },
    },
  }
  for (const [key, record] of Object.entries(drawings)) seed[key] = { [PANEL]: record }
  let profileRequests = 0
  await page.route(/\/klines\/volume-profile/, (route) => {
    profileRequests += 1
    const params = new URL(route.request().url()).searchParams
    const [start, end] = [Number(params.get('start_time')), Number(params.get('end_time'))]
    return route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        exchange: 'binance',
        symbol: 'BTCUSDT',
        start_time: start,
        end_time: end,
        source_interval: INTERVAL,
        candles: candles().filter(({ time }) => time >= start && time < end),
        available_from: null,
        history_unavailable: false,
      }),
    })
  })
  await page.addInitScript(() => {
    if (localStorage.getItem('0xdeck-theme') === null) localStorage.setItem('0xdeck-theme', 'black')
  })
  await openChart(page, seed, ['triple-ema', 'rsi', 'rolling-vwap-distance'])
  await expect.poll(() => profileRequests).toBeGreaterThan(0)
  await page.waitForTimeout(500)
  const black = await chartImage(page)

  await selectTheme(page, 'Cream')
  await expect(chart(page)).toHaveAttribute('data-candle-rising-color', '#957B60')
  await expect(chart(page)).toHaveAttribute('data-candle-falling-color', '#4A3A2E')
  const cream = await chartImage(page)
  const pale = await countColors(page, cream, { up: '#DBDBDB', line: '#D4D4D4', green: '#22C55E' })
  // A few antialiased pixels can have any color.
  for (const [name, count] of Object.entries(pale)) expect(count, name).toBeLessThan(20)
  const own = await countColors(page, cream, { up: '#957B60', down: '#4A3A2E', line: '#3F3127' })
  for (const [name, count] of Object.entries(own)) expect(count, name).toBeGreaterThan(20)

  // The mounted chart changes in place to exactly what a fresh load of Cream shows.
  await page.reload()
  await waitForChart(page)
  const reloaded = await chartImage(page)
  expect(await changedPixels(page, cream, reloaded)).toBe(0)

  await selectTheme(page, 'Black')
  await expect(chart(page)).toHaveAttribute('data-candle-rising-color', '#FF00CC')
  expect(await changedPixels(page, black, await chartImage(page))).toBe(0)
})
