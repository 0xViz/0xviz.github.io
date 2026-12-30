import { Btc15mCheapestPairPanel } from '@/Btc15mCheapestPairPanel'
import { Btc15mOrderbookPanel } from '@/Btc15mOrderbookPanel'
import { Btc15mUpDownPanel } from '@/Btc15mUpDownPanel'
import { Btc15mWatchlistPanel } from '@/Btc15mWatchlistPanel'
import { BinaryHeatPanel, BinaryWidePanel, BinaryZoomPanel } from '@/BinaryWidePanel'
import { BtcPerpetualChartPanel } from '@/BtcPerpetualChartPanel'
import { Btc15mOddsCardPanel } from '@/Btc15mOddsCardPanel'
import { StatCardPanel } from '@/StatCardPanel'
import {
  BTC_USDM_KLINE_CHANNELS,
  HYPERLIQUID_BTC_KLINE_CHANNELS,
} from '@/market/types'
import { BINANCE_TRADES_CHANNEL } from '@/market/binanceTrades'
import { perpTickerChannel, TICKER_EXCHANGE_OPTIONS } from '@/market/perpTicker'
import { CountdownPosterPanel } from '@/CountdownPosterPanel'
import { MarketTimesPanel } from '@/MarketTimesPanel'
import { NotesPanel } from '@/NotesPanel'
import { WidgetButtonPanel } from '@/WidgetButtonPanel'
import type { WidgetDefinition, WidgetInstanceProps } from '@/widgets/registry/types'

export const WIDGET_REGISTRY = [
  {
    id: 'notes',
    title: 'Notes',
    description: 'Markdown · local save',
    component: function NotesWidget(props: WidgetInstanceProps) {
      return <NotesPanel panelId={props.panelId} />
    },
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 24, y: 0, w: 12, h: 32, minW: 5, minH: 8 },
    openSize: { w: 5, h: 18 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'workspace',
    data: { kind: 'none' },
  },
  {
    id: 'market-times',
    title: 'Market Times',
    description: 'Exchange sessions · open/close',
    component: function MarketTimesWidget(props: WidgetInstanceProps) {
      void props
      return <MarketTimesPanel />
    },
    grid: { x: 0, y: 0, w: 10, h: 12, minW: 5, minH: 6 },
    openSize: { w: 5, h: 18 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    data: { kind: 'none' },
  },
  {
    id: 'btc-perpetual-chart',
    title: 'Perp Chart',
    description: 'BTCUSDT perpetual · candles · EMA',
    category: 'charts',
    /** Keep the header to the four dropdowns — no static title. */
    hideHeaderTitle: true,
    component: BtcPerpetualChartPanel,
    grid: { x: 0, y: 0, w: 24, h: 32, minW: 9, minH: 10 },
    // Half the width; two rows of them fit on a laptop screen.
    openSize: { w: 18, h: 18 },
    headerSettings: {
      exchange: true,
      interval: true,
      indicators: true,
      tools: true,
    },
    stateScope: 'instance',
    data: {
      kind: 'query-and-stream',
      queries: ['candles'],
      channels: [
        ...Object.values(BTC_USDM_KLINE_CHANNELS),
        ...Object.values(HYPERLIQUID_BTC_KLINE_CHANNELS),
      ],
    },
  },
  {
    id: 'stat-card',
    title: 'Stat Card',
    description: 'BTC price · 24h change',
    component: StatCardPanel,
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 0, y: 0, w: 4, h: 4, minW: 4, minH: 4 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    data: {
      kind: 'query-and-stream',
      queries: ['candles'],
      channels: TICKER_EXCHANGE_OPTIONS.map(({ value }) => perpTickerChannel(value)),
    },
  },
  {
    id: 'polymarket-odds-card',
    title: 'BTC 15m Odds',
    description: 'Polymarket, Lighter or Hyperliquid · Up and Down price, time left',
    category: 'btc-15m',
    component: Btc15mOddsCardPanel,
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 0, y: 0, w: 4, h: 6, minW: 4, minH: 6 },
    openSize: { w: 6, h: 9 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    // Its channel changes with the chosen market and every round (`useBtc15mOdds.ts`).
    data: { kind: 'none' },
  },
  {
    id: 'btc-15m-watchlist',
    title: 'BTC 15m Watchlist',
    description: 'Polymarket, Lighter, Hyperliquid · Up and Down price, volume, target',
    category: 'btc-15m',
    component: Btc15mWatchlistPanel,
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 0, y: 0, w: 5, h: 9, minW: 5, minH: 9 },
    openSize: { w: 12, h: 12 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    // Its channels change with every round (`btc15mWatchlistFeed.ts`).
    data: { kind: 'none' },
  },
  {
    id: 'btc-15m-cheapest-pair',
    title: 'BTC 15m Cheapest Pair',
    description: 'Cheapest Up and Down across markets, against the 100¢ they pay',
    category: 'btc-15m',
    component: Btc15mCheapestPairPanel,
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 0, y: 0, w: 8, h: 13, minW: 8, minH: 13 },
    openSize: { w: 12, h: 13 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    // Its channels change with every round (`btc15mWatchlistFeed.ts`).
    data: { kind: 'none' },
  },
  {
    id: 'btc-15m-up-down',
    title: 'BTC 15m Up vs Down',
    description: 'What every 15-minute BTC market expects, as bars',
    category: 'btc-15m',
    component: Btc15mUpDownPanel,
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 0, y: 0, w: 8, h: 15, minW: 8, minH: 15 },
    openSize: { w: 12, h: 15 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    // Its channels change with every round (`btc15mWatchlistFeed.ts`).
    data: { kind: 'none' },
  },
  {
    id: 'btc-15m-orderbook',
    title: 'BTC 15m Orderbook',
    description: 'Buyers and sellers of one market, and what an order would cost',
    category: 'btc-15m',
    component: Btc15mOrderbookPanel,
    hideHeaderTitle: true,
    headerSlot: true,
    grid: { x: 0, y: 0, w: 6, h: 14, minW: 6, minH: 14 },
    openSize: { w: 8, h: 24 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    // Its channel changes with the chosen market and every round (`btc15mOrderbookFeed.ts`).
    data: { kind: 'none' },
  },
  {
    id: 'countdown-15m',
    title: '15min Countdown',
    description: 'Time left in the 15-minute round, as a poster',
    category: 'btc-15m',
    component: CountdownPosterPanel,
    hideHeaderTitle: true,
    grid: { x: 0, y: 0, w: 2, h: 6, minW: 2, minH: 6 },
    openSize: { w: 8, h: 23 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    data: { kind: 'none' },
  },
  {
    id: 'binary-wide-15m',
    title: '15min Binary Wide',
    description: 'BTC perp · 15-minute rounds with indicators',
    category: 'charts',
    component: BinaryWidePanel,
    // Room for the strips below the chart.
    grid: { x: 0, y: 0, w: 8, h: 22, minW: 8, minH: 22 },
    openSize: { w: 18, h: 30 },
    headerSettings: {
      exchange: true,
      interval: true,
      indicators: true,
      chartMenu: true,
    },
    stateScope: 'instance',
    data: {
      kind: 'query-and-stream',
      queries: ['candles'],
      channel: BINANCE_TRADES_CHANNEL,
    },
  },
  {
    id: 'binary-zoom-15m',
    title: '15min Binary Zoom',
    hideHeaderTitle: true,
    headerSlot: true,
    description: 'BTC perp · the last 2¼ minutes with the 15-minute candle',
    category: 'charts',
    component: BinaryZoomPanel,
    grid: { x: 0, y: 0, w: 8, h: 22, minW: 8, minH: 22 },
    openSize: { w: 18, h: 30 },
    headerSettings: {
      exchange: true,
      interval: false,
      indicators: true,
      chartMenu: true,
    },
    stateScope: 'instance',
    data: {
      kind: 'query-and-stream',
      queries: ['candles'],
      channel: BINANCE_TRADES_CHANNEL,
    },
  },
  {
    id: 'binary-heat-15m',
    title: '15min Binary Heat',
    hideHeaderTitle: true,
    headerSlot: true,
    description: 'BTC perp · liquidations, stops and take profits at their prices',
    category: 'charts',
    component: BinaryHeatPanel,
    grid: { x: 0, y: 0, w: 8, h: 22, minW: 8, minH: 22 },
    openSize: { w: 18, h: 30 },
    headerSettings: {
      exchange: true,
      interval: false,
      indicators: true,
      chartMenu: true,
    },
    stateScope: 'instance',
    data: {
      kind: 'query-and-stream',
      queries: ['candles'],
      channel: BINANCE_TRADES_CHANNEL,
    },
  },
  {
    id: 'widget-button',
    title: 'Widget Button',
    description: 'A button on the canvas that opens the widget gallery',
    component: WidgetButtonPanel,
    bare: true,
    grid: { x: 0, y: 0, w: 1, h: 2, minW: 1, minH: 2, maxW: 1, maxH: 2 },
    headerSettings: {
      interval: false,
      indicators: false,
    },
    stateScope: 'instance',
    data: { kind: 'none' },
  },
] as const satisfies readonly WidgetDefinition[]

export type WidgetId = (typeof WIDGET_REGISTRY)[number]['id']
