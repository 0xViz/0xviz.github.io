# Widget Guide

How to add or customize widgets in 0xViz. **Normative rules:** [WIDGET-STANDARD.md](./WIDGET-STANDARD.md). **Starter copy-paste:** [../templates/widget/README.md](../templates/widget/README.md). Shell, grid, and themes: [THEME-GUIDE.md](./THEME-GUIDE.md). Backend API: [../backend/README.md](../backend/README.md).

0xViz is widget-native: start from [templates/widget/](../templates/widget/) or built-in panels, then add your own **reusable** market research widgets.

**Scope:** Widget **body** only. The shell (title bar, header dropdowns, close, resize) lives in `App.tsx` as a shadcn `Card` and is shared by all widgets.

---

## Reusable widget model

A widget is reusable in three ways:

| Concept | What it means |
|---------|----------------|
| **Template** | One entry in `WIDGET_REGISTRY` (`src/widgets/registry/definitions.tsx`) |
| **Instance** | Each add from the Add widget menu → unique id (`notes-a1b2c3`), own settings and grid slot |
| **Portable** | Body + libs from another project; wire via one registry entry + `*Panel.tsx` |

Example: **Market Times** — session logic in `src/lib/marketSessions.ts`, body in `MarketTimesPanel.tsx`, no backend required.

Rules:

- Register the template once in the registry; users can add as many instances as they need
- Key per-instance state by `panelId` unless `stateScope` is `workspace`
- Do not duplicate shell chrome in widget bodies
- Prefer shadcn semantic tokens over hardcoded colors when porting CSS

---

## Anatomy

| Layer | File | Responsibility |
|-------|------|----------------|
| Shell | `src/App.tsx` | shadcn `Card` — title, header dropdowns, close, drag/resize |
| Registry | `src/widgets/registry/` | `WidgetDefinition` — component, layout, header fields, data metadata |
| Body | `src/*Panel.tsx` | Widget-specific UI + data hooks |

```
┌─ CardHeader ──────────────────────────────────────┐
│  [Exchange ▾] [Interval ▾] [Tools ▾]           ×  │
├─ CardContent ─────────────────────────────────────┤
│  … widget content …                               │
└───────────────────────────────────────────────────┘
```

Market widgets show compact dropdowns in the panel header (`PanelHeaderControls`).

---

## Widget instances

- `WIDGET_REGISTRY` in `src/widgets/registry/definitions.tsx`
- `panels.ts` derives `PANEL_CATALOG` and instance helpers from the registry
- Each added widget gets a **unique instance id** (`notes-a1b2c3`) via `createPanelInstance()`
- **Add widget** menu → pick type → **adds** a new instance (`WidgetSelect` reads the registry)
- Panel **X** → removes that instance
- Layout `i` field = instance id

---

## Add a new widget

Follow [WIDGET-STANDARD.md](./WIDGET-STANDARD.md), then:

1. Copy [templates/widget/WidgetPanel.tsx](../templates/widget/WidgetPanel.tsx) into `src/` (or author your own body).
2. Add one `WidgetDefinition` in `src/widgets/registry/definitions.tsx`.

### 1. Register in `definitions.tsx`

```tsx
{
  id: 'mywidget',
  title: 'My Widget',
  description: 'Optional subtitle',
  component: MyWidgetPanel,
  grid: { x: 0, y: 0, w: 6, h: 6, minW: 6, minH: 6 },
  headerSettings: {
    interval: false,
    indicators: false,
  },
  stateScope: 'instance',
  data: { kind: 'none' },
},
```

- `minW` × `minH` — minimum size
- `openSize: { w, h }` (next to `grid`) — size when added from the Add widget menu; without it the minimum size
- lg grid: 36 columns, `rowHeight` 11px → height ≈ `h × 11px`
- `data.kind: 'none'` when the widget has no backend queries; use `rest` with `candles` for metadata only
- Live data: `stream` (`channel`) or `query-and-stream` (`queries` + `channel` / `channels`) — **Perp Chart** (`btc-perpetual-chart`) uses `query-and-stream` with REST candles and per-interval WebSocket channels (see [WIDGET-STANDARD](./WIDGET-STANDARD.md))
- Market widgets can set `headerSettings.interval`, `indicators`, and `tools`; register values via `useMarketWidgetSettings` in the panel body
- A chart without candles sets `headerSettings.chartMenu` for the Chart settings menu and note, and registers its own `marketIntervalOptions` and indicators with `useWidgetSettingsRegistration` (example: `useBinaryWideIndicators.ts`)
- `widgetHasHeaderControls(definition)` in the registry drives header chrome (interval, indicators, **tools**) — no separate configurable set

### 2. Create panel component

```tsx
import type { WidgetInstanceProps } from '@/widgets/registry/types'

export function MyWidgetPanel({ panelId, headerSettings }: WidgetInstanceProps) {
  // …
}
```

`App.tsx` renders `definition.component` with `panelId` and `headerSettings` from the registry.

### 3. Widget picker

`WidgetSelect.tsx` lists `WIDGET_REGISTRY` — new entries appear automatically. So does the gallery of the Widget Button (`WidgetGallery.tsx`): set `category` for its group and add a drawing to `WidgetPreview.tsx`.

---

## Data contract

Shared types live in `src/widgets/data/types.ts`:

- **Query names** — `WidgetDataQuerySource` (`candles`) appear in each widget’s registry `data` metadata (`definitions.tsx`).

Registry metadata does **not** run queries in this stage — panels fetch via `api/client.ts`.

### Data widget UI states

Data panels use `WidgetDataStateView` (`src/widgets/components/WidgetDataStateView.tsx`) while loading and for errors (`loading`, `error`). Pass an optional `loadingFallback` to keep a widget-specific skeleton; otherwise a simple shared loading placeholder is shown. A widget that can recover retries by itself and passes `onRetry`, which adds a **Retry** button (Perp Chart: `src/market/chartLoadRetry.ts`). **Ready** content stays in each panel component. Notes and Market Times do not use this boundary — they load no market data.

### WebSocket stream foundation

Registry `data` kinds `stream` and `query-and-stream` carry `channel` or `channels` for live feeds. Shared transport lives in `src/widgets/stream/` (`WidgetStreamClient`, message types). The price ticker always, and candle channels by default, connect straight to the exchange. Other channels, and candle channels with `VITE_MARKET_DATA_SOURCE=relay`, connect to same-origin `/api/ws/{channel}`, which Vite proxies to the backend on port 57342.

Subscribe with `subscribeWidgetStream(channel, handlers)` from `@/widgets/stream/sharedClient`, **not** with a fresh `WidgetStreamClient` per widget: the channel name is the subscription identity, so a ref-counted hub (`src/lib/streamSubscriptionRegistry.ts`) keeps exactly one socket per channel while any panel needs it, fans messages and connection state out to every subscriber, and closes it with the last unsubscribe (Issue #238 measured two panels dialing two identical sockets). Use `WidgetStreamClient` directly only for a deliberately unshared connection.

Identical reads are shared too: `createRequestCache` (`src/lib/requestCache.ts`) joins in-flight requests and reuses a settled response for a short TTL, which is what the market klines/context/history, liquidation page and bucket clients use. A widget that would otherwise re-request the same payload on a remount or a sibling panel should route through the same helper.

**Perp Chart** is the built-in live widget: it loads history over REST and subscribes to `binance.usdm.btcusdt.kline.{interval}` for candle updates. Both go straight to the exchange by default; `VITE_MARKET_DATA_SOURCE=relay` routes them through the backend.

---

## Built-in widgets

| Widget | id | Data hook | Header fields |
|--------|------|-----------|------------------|
| Notes | `notes` | `notesStorage` | — |
| Market Times | `market-times` | `marketSessions` lib | — |
| Stat Card | `stat-card` | `useBtcPriceStat` (REST history + shared ticker stream) | exchange, in its own `headerSlot` |
| BTC 15m Odds | `polymarket-odds-card` | `useBtc15mOdds`: `polymarketOddsFeed.ts` for Polymarket, `btc15mWatchlistFeed.ts` for the others (one feed each for all cards) | market, in its own `headerSlot` |
| BTC 15m Watchlist | `btc-15m-watchlist` | `btc15mWatchlistFeed.ts` (market lookup and quote streams of Polymarket, Lighter and Hyperliquid, one for all watchlists) | — |
| BTC 15m Cheapest Pair | `btc-15m-cheapest-pair` | `btc15mWatchlistFeed.ts`, `cheapestPair` | — |
| BTC 15m Up vs Down | `btc-15m-up-down` | `btc15mWatchlistFeed.ts`, `describeLean` | — |
| BTC 15m Orderbook | `btc-15m-orderbook` | `btc15mOrderbookFeed.ts` (one feed per market for all panels), `orderbookStreams.ts`, `orderbook.ts` | market, side and order size, in its own `headerSlot` and body |
| 15min Countdown | `countdown-15m` | `readCountdownFace` (`lib/countdownPoster.ts`), local clock only | — |
| 15min Binary Wide | `binary-wide-15m` | `useBinaryRound` (one shared feed per exchange: past trades, 1m candles and the trade stream); liquidations and liquidation levels like the Perp Chart | exchange, interval, indicators, chart settings, note |
| 15min Binary Zoom | `binary-zoom-15m` | Same as 15min Binary Wide | exchange, indicators, chart settings, note |
| 15min Binary Heat | `binary-heat-15m` | Same as 15min Binary Wide | exchange, indicators, chart settings, note |
| Perp Chart | `btc-perpetual-chart` | `BtcPerpetualChartPanel` (REST + `WidgetStreamClient`) | exchange, interval, indicators, tools (panel header shows no static title — `hideHeaderTitle`) |

Perp Chart tools (when `headerSettings.tools` is true): Fixed Range Volume Profile, Rectangle / Box, Line, Anchored VWAP — instances persist per `panelId` (`0xdeck-widget-fixed-range-vp-instances`, `0xdeck-widget-rectangle-instances`, `0xdeck-widget-line-instances`, `0xdeck-widget-anchored-vwap-instances`). Rolling VWAP overlay instances (settings embedded per instance) persist under `0xdeck-widget-rolling-vwap-instances`; `0xdeck-widget-rolling-vwap-settings` is legacy migration input only. See [README Perp Chart](../README.md#perp-chart-widget).

## Semantic colors

| Token / class | Meaning |
|---------------|---------|
| `text-foreground` | Primary data |
| `text-muted-foreground` | Labels, secondary text |
| `text-bid` / `text-ask` | Buy / sell side |
| `text-up` / `text-down` | Positive / negative change |
| `text-long` / `text-short` | Position side |

Typography: Inter (theme default), `text-xs`, `tabular-nums` for numbers.

---

## Checklist

- [ ] Entry in `WIDGET_REGISTRY` with `grid.minW` / `grid.minH` and `headerSettings`
- [ ] Panel component accepts `WidgetInstanceProps`
- [ ] shadcn components; no hardcoded colors
- [ ] Per-widget state keyed by `panelId` (instance id) when `stateScope: 'instance'`
- [ ] No widget-specific shell chrome in `App.tsx`
