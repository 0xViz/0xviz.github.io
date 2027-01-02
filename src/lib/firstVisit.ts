import { WORKSPACE_STORAGE_KEY, WORKSPACE_STORAGE_VERSION } from './workspaceModel.ts'
import { TOUR_STORAGE_KEY, TOUR_WORKSPACE_ID } from './tour.ts'
import { CURRENT_GRID_VERSION } from './workspaceStorage.ts'

/**
 * What a first visitor finds: an empty Workspace 1, and three example workspaces next to it that show
 * what the widgets are for, two of them with a note that explains how to read it. They are written once,
 * as ordinary stored data, so they can be changed and deleted like everything the user makes.
 */
const PREFIX = '0xdeck-'

const VWAP_WORKSPACE = TOUR_WORKSPACE_ID
const BINARY_WORKSPACE = 'ws-example-binary'
const PERIODS_WORKSPACE = 'ws-example-time-vwaps'
const VWAP_CHART = 'btc-perpetual-chart-example'

/** One chart per VWAP period, each on an interval that shows several of its periods. */
const PERIOD_CHARTS = [
  { id: 'btc-perpetual-chart-example-daily', interval: '30m', indicator: 'daily-vwap' },
  { id: 'btc-perpetual-chart-example-weekly', interval: '4h', indicator: 'weekly-vwap' },
  { id: 'btc-perpetual-chart-example-monthly', interval: '1d', indicator: 'monthly-vwap' },
  { id: 'btc-perpetual-chart-example-quarterly', interval: '1d', indicator: 'quarterly-vwap' },
  { id: 'btc-perpetual-chart-example-yearly', interval: '1w', indicator: 'yearly-vwap' },
]
const [DAILY, WEEKLY, MONTHLY, QUARTERLY, YEARLY] = PERIOD_CHARTS.map(({ id }) => id)

// The Notes panel opens in the editor, so these read well without the preview.
const VWAP_NOTE = `# How to read this screen

Is BTC far from its average price, or close to it?

Chart: BTC in 15-minute candles. The line in the middle is the Rolling VWAP, the average price of the last 24 hours in which larger trades count more. The bands around it show how far the price usually moves away.

Lower pane: the same distance in percent. 0 % is the VWAP itself. Beyond +1 % or -1 % the line is colored.

Card: the live price and its change in 24 hours.

## Try this

- Change 15m to 1H: the average then covers a week.
- Double-click the VWAP line to change its window and bands.
- Add RSI or liquidations from the Indicators menu.
- No candles? Binance may not work where you are. Change BN to HL.

This is an example. Change it, or right-click its icon at the top left to delete it.
`

const BINARY_NOTE = `# How to read this screen

Will BTC be higher or lower when this round ends? A round takes 15 minutes.

Chart: the live price against the opening price of the round.

Watchlist: one row per market. Up at 60¢ pays 100¢ if Up wins, else nothing. Target is the price Up has to reach. Each market sets its own, so it can differ from the chart.

Orderbook: what buying really costs. Enter a number of contracts to see the average price.

## Try this

- Choose another market in the Orderbook header.
- Point at the past in the chart to see its price.
- No price? Change BN to HL in the chart.

This is an example. Change it, or right-click its icon at the top left to delete it.
`

const place = (i: string, x: number, y: number, w: number, h: number) => ({ i, x, y, w, h })

/** 38 rows, so each example fits one screen of a 1440 × 900 display. */
export const EXAMPLE_WORKSPACES = [
  {
    id: VWAP_WORKSPACE,
    name: 'BTC Perp VWAP',
    layout: [
      place(VWAP_CHART, 0, 0, 27, 38),
      place('stat-card-example', 27, 0, 9, 8),
      place('notes-example-vwap', 27, 8, 9, 30),
    ],
  },
  {
    id: BINARY_WORKSPACE,
    name: 'BTC 15m Binary',
    layout: [
      place('binary-zoom-15m-example', 0, 0, 20, 38),
      place('btc-15m-watchlist-example', 20, 0, 16, 12),
      place('btc-15m-orderbook-example', 20, 12, 8, 26),
      place('countdown-15m-example', 28, 12, 8, 7),
      place('notes-example-binary', 28, 19, 8, 19),
    ],
  },
  {
    id: PERIODS_WORKSPACE,
    name: 'BTC Time Based VWAPs',
    layout: [
      place(DAILY, 0, 0, 18, 19),
      place(MONTHLY, 18, 0, 18, 19),
      place(WEEKLY, 0, 19, 18, 19),
      place(QUARTERLY, 18, 19, 9, 19),
      place(YEARLY, 27, 19, 9, 19),
    ],
  },
]

function guideNote(content: string) {
  const id = 'guide'
  return {
    files: [{ id, name: 'how-to-read-this-screen.md', source: 'local' }],
    contents: { [id]: content },
    activeId: id,
    openIds: [id],
  }
}

/** Every key with its value. The workspaces come last: without them nothing refers to the others. */
export function firstVisitData(): [key: string, value: string][] {
  const data: [string, unknown][] = [
    [
      '0xdeck-widget-market-intervals',
      {
        [VWAP_CHART]: '15m',
        ...Object.fromEntries(PERIOD_CHARTS.map(({ id, interval }) => [id, interval])),
      },
    ],
    [
      '0xdeck-widget-market-indicators',
      {
        [VWAP_CHART]: ['rolling-vwap-distance'],
        ...Object.fromEntries(PERIOD_CHARTS.map(({ id, indicator }) => [id, [indicator]])),
      },
    ],
    [
      '0xdeck-widget-rolling-vwap-instances',
      // Everything left out gets its default, colors those of the active theme.
      {
        [VWAP_CHART]: [
          {
            id: 'rvwap-example',
            enabled: true,
            displaySequence: 1,
            settings: { multipliers: { multiplier1: 1, multiplier2: 2, multiplier3: 0 } },
          },
        ],
      },
    ],
    [`0xdeck-notes:${VWAP_WORKSPACE}`, guideNote(VWAP_NOTE)],
    [`0xdeck-notes:${BINARY_WORKSPACE}`, guideNote(BINARY_NOTE)],
    [
      WORKSPACE_STORAGE_KEY,
      {
        version: WORKSPACE_STORAGE_VERSION,
        activeWorkspaceId: 'ws-1',
        workspaces: [{ id: 'ws-1', layout: [] }, ...EXAMPLE_WORKSPACES].map((workspace) => ({
          ...workspace,
          activePanels: workspace.layout.map(({ i }) => i),
          gridVersion: CURRENT_GRID_VERSION,
        })),
      },
    ],
  ]
  return [
    // The tour cannot tell a first visit by missing data any more.
    [TOUR_STORAGE_KEY, 'open'],
    ...data.map(([key, value]): [string, string] => [key, JSON.stringify(value)]),
  ]
}

type FirstVisitStorage = Pick<Storage, 'length' | 'key' | 'setItem' | 'removeItem'>

/**
 * Runs before anything else is stored. Every earlier visit left at least the theme, also one that
 * changed nothing, so whoever was here before keeps what they had.
 */
export function prepareFirstVisit(storage: FirstVisitStorage): void {
  const written: string[] = []
  try {
    for (let index = 0; index < storage.length; index += 1) {
      if (storage.key(index)?.startsWith(PREFIX)) return
    }
    for (const [key, value] of firstVisitData()) {
      storage.setItem(key, value)
      written.push(key)
    }
  } catch {
    // Storage is full or blocked: the app opens with its default panels instead.
    for (const key of written) storage.removeItem(key)
  }
}
