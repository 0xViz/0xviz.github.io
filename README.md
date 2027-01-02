# 0xViz

**A browser-first, open-source workspace for crypto market research.** Arrange live BTC charts, market data and notes on your own canvas. Add the same widget several times and give each copy its own place and settings.

**[Open 0xViz](https://0xviz.github.io/)** · [How to use it](docs/USAGE.md) · [Build a widget](docs/WIDGET-GUIDE.md#add-a-new-widget) · [Vision](docs/product/PRODUCT-VISION.md) · [Roadmap](docs/NEXT-STEPS.md) · [Contribute](CONTRIBUTING.md)

No installation, account or wallet connection is needed to start. Your workspaces stay in this browser.

![A workspace with three BTC charts, separate Binance, Hyperliquid and Lighter price cards, Notes and Market Times](docs/0xviz-preview.png)

*One workspace, three uses of Stat Card. Each card follows a different exchange.*

## Try it in the browser

1. [Open the app](https://0xviz.github.io/). On your first visit, keep the **Perp Chart** and **Notes** panels that open together. If you already have a workspace, use **Add widget** to add either panel if it is missing.
2. Choose **Add widget → Stat Card** three times. Set one card to **BN** (Binance), one to **HL** (Hyperliquid) and one to **LT** (Lighter).
3. Put the cards beside the chart. Change one card’s exchange and watch the other two keep their selections. Add a note about what you see.

The [13 built-in widgets](docs/README.md#widgets-at-a-glance) also let you [follow a 15-minute BTC market](docs/USAGE.md#follow-a-15-minute-round), inspect an order book or keep a large countdown in view. **Widget Button** opens a searchable gallery wherever you place it.

## What you can do today

| Goal | How it works |
| --- | --- |
| Compare markets | Perp Chart shows BTC perpetual candles from Binance USD-M or Hyperliquid. Stat Card also supports Lighter. Check the source for each series in the [chart reference](#perp-chart-widget). |
| Inspect public trades | [Select a public Hyperliquid or Lighter address](docs/USAGE.md#inspect-a-public-address) on a chart. The app reads public data without signing or placing orders. |
| Make the layout your own | Drag, resize, overlap or [arrange panels with the keyboard](docs/USAGE.md#arrange-panels). Choose one of 17 built-in themes or create your own. |
| Keep your work | Layouts, notes, settings and drawings are stored locally. [Download a backup](docs/USAGE.md#keep-your-work-safe) before clearing browser data or moving devices. Restoring replaces the destination’s saved data. |

Live widgets depend on external providers. The browser reads most feeds directly. Binance offers no past liquidations, so they are shown from the moment the page connects. The [data guide](docs/USAGE.md#check-the-source) explains why two panels may show data from different sources.

## Supported browser

0xViz supports the current version of **Google Chrome on desktop**, with a mouse and keyboard. The browser tests run in Chromium, the open-source browser behind Chrome, at 1440 × 900, with extra checks at narrower widths.

Other browsers and phones are not supported yet. The app may open there, but parts of it may not work, and we do not test them regularly.

## Data sources

Market data comes from Binance, Hyperliquid, Lighter, Polymarket and MarketLens. Outfox and Outcome markets are read through Hyperliquid.

0xViz is an independent project and is not affiliated with or endorsed by any of them. Data can be late, incomplete or wrong. Nothing here is financial advice.

## Create your own widget

A **widget definition** connects a panel body to the workspace. Each time you add it, the workspace creates an **instance** with a separate ID. The shell handles the grid and standard panel controls. The widget owns its content and declares which state it shares. For example, Notes panels in one workspace share files.

1. Work in a [local checkout](CONTRIBUTING.md#set-up). Start from the [sample panel](templates/widget/README.md).
2. Adapt its body and add one entry to the [registry](src/widgets/registry/definitions.tsx). The picker reads that registry.
3. Add two instances to your local workspace. Check that each keeps its position after reload. For a live panel, [trace Stat Card](docs/WIDGET-GUIDE.md#trace-a-live-widget) from its exchange selector to the shared subscription.

[Widget contract](docs/WIDGET-STANDARD.md) · [Development guide](docs/WIDGET-GUIDE.md) · [Agent instructions](AGENTS.md)

## Where we want to go

We want people to visualize open data from crypto and onchain markets, trace a result to its source and build tools they can take with them. Modularity makes this possible.

One goal is a standalone widget file you can write by hand or describe to an agent using 0xViz MCP tools, then import into your browser. File import, MCP-assisted creation and a personal widget library are **future goals**. Today, custom widgets are built in source.

[Current product](docs/PRODUCT-POSITIONING.md) · [Product vision](docs/product/PRODUCT-VISION.md) · [Roadmap and task status](docs/NEXT-STEPS.md) · [Launch review method](docs/audit/README.md)

## Quick start

For local development, follow [setup and verification](CONTRIBUTING.md#set-up). The frontend uses Node.js 24 and runs on port `57341`. The optional [FastAPI service](backend/README.md) runs on `57342` for API and relay work. Live data requires network access.

The frontend uses React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui and react-grid-layout v2. The optional backend uses FastAPI and DuckDB.

## Contributing

- [Report a bug or suggest an idea](CONTRIBUTING.md#report-a-bug-or-suggest-an-idea). For sensitive findings, [report privately](SECURITY.md).
- [Choose a change](CONTRIBUTING.md#choose-a-change) and [check it locally](CONTRIBUTING.md#verification).
- [Continue an assigned task](AGENTS.md#select-or-resume-work) from the GitHub issue and latest handoff. The owner decides what merges.

## Documentation

Use the [documentation index](docs/README.md) to find guides for users, contributors and agents. For implementation details, see the [architecture](AGENTS.md#architecture-read-this-first), [chart object standard](docs/CHART-OBJECT-STANDARD.md), [theme guide](docs/THEME-GUIDE.md) and [deployment guide](docs/DEPLOY.md).

## Workspace navigation

Press `m` and then `1`–`9` to jump between nine screens within a workspace. The right-side buttons reach screens I–V. **Screen Lock** holds the current screen while still allowing jumps. [Workspace controls](docs/USAGE.md#workspaces-and-screens)

<details>
<summary>Screen position, scrolling and keyboard behavior</summary>

Double-click a screen button to name it for that workspace. With focus outside an editable field, press the digit within about half a second of `m`. Each browser tab remembers its screen on reload. New tabs start on Screen 1.

With **Screen Lock** on, the workspace returns to the selected screen after scrolling or resizing. You can still jump to a different screen, drag a panel, scroll inside a panel or zoom a chart. The lock resets on reload.

For the implementation, see [screen navigation](src/screenNavigationShortcuts.ts) and [workspace persistence](AGENTS.md#persistence-keys-localstorage).

</details>

## Perp Chart widget

Select an exchange and interval in the header. Use **Indicators** to add a study, **Tools** to draw and **Chart settings** to clone the chart. [Chart controls and examples](docs/USAGE.md#use-the-chart)

<details>
<summary>Data sources, history limits, indicator availability, tools and saved settings</summary>

Live **BTC perpetual** chart (TradingView Lightweight Charts) with a header **Exchange** picker (`BN` = Binance, `HL` = Hyperliquid). The panel header shows only its **Exchange** and **Interval** dropdowns and the **Indicators**, **Tools**, **Chart settings** and **Chart note** icons — no static `Perp Chart` title. Each chart has its own **read-only wallet**, chosen in its Chart settings menu, which supplies **Position Markers** on its candle series. An arrow shows a buy (up, below the candle) or a sell (down, above it), not whether the trade opened or closed a position:

- **Binance USD-M `BTCUSDT`** (default) — the browser reads candles directly from Binance's public REST and WebSocket endpoints; no backend is needed. A dropped connection retries until it is back and first loads the candles it missed.
- **Hyperliquid `BTC`** — `POST /info` `candleSnapshot` REST klines + WebSocket candle subscription, also read directly by the browser with the same reconnect behaviour. Fills come from a read-only Hyperliquid account address (`userFills` / `userFillsByTime`); a chart without its own wallet shows an **Example wallet**, a large public BTC trader (`DEFAULT_HYPERLIQUID_ACCOUNT_ADDRESS`).
- **Wallet: Lighter** — public Lighter mainnet REST (`/api/v1/account`, `/api/v1/trades`, market id `1` = BTC perp) from the browser. No wallet connection, signature, API key or trading permission. Lighter adds **markers only**; it is not a candle exchange.

Klines, VWAP context and live candles of both exchanges are fetched directly (`src/market/binanceKlinesDirect.ts`, `src/market/hyperliquidKlinesDirect.ts`, `src/market/directKlineStream.ts`). The fixed-range volume profile (`src/market/volumeProfileKlinesDirect.ts`) and Hyperliquid account fills (`src/market/hyperliquidFillsDirect.ts`) are read directly too. New Binance liquidations come straight from Binance's `forceOrder` stream (`src/market/liquidationsDirect.ts`). Binance has no public liquidation history and the app reads none from another server, so liquidations start when the page connects, and the chart says from when on they are shown and when none were received (`src/market/liveLiquidations.ts`). A reload starts again. `VITE_MARKET_DATA_SOURCE=relay` routes all of these reads through the backend again; the Playwright and perf suites use it because they mock `/api` (see [backend/README.md](backend/README.md)). Exchange selection is per widget instance and persisted under `0xdeck-widget-market-exchanges` (default `binance` when unset/invalid).

![A Perp Chart on 1H with a Rolling VWAP, Liquidation Levels, RSI and Aggregated Liquidations](docs/0xviz-perp-chart-preview.png)

| Topic | Behavior |
|-------|----------|
| **Exchange** | `Binance` (default) / `Hyperliquid` — first header dropdown, per widget instance |
| **Candle colors** | The chart's **Chart settings** gear → **Candle colors** opens a settings dialog with one row each for **Body**, **Borders** and **Wick**. Every part has its own rising/falling colors from the shared palette / custom HEX picker, an on/off checkbox and one 0–100 opacity slider shared by its two directions. Borders default to off and use the native 1px candle border; the dialog has no width or custom renderer. The record belongs to one chart (`0xdeck-widget-candle-colors`), applies on both candle exchanges, defaults to `#DBDBDB` / `#808080` (`#957B60` / `#4A3A2E` in Cream) with Body and Wick on, Borders off, every opacity 100, survives reload, and a theme switch never resets it. A chart without its own colors starts from the former global preference (`0xdeck-candle-colors`), including a legacy `{ rising, falling }` pair. Edits show on the chart at once; `Save` keeps them without recreating the chart, resetting the viewport or refetching history, `Cancel`/`X`/`Esc`/outside click put the saved look back, and `Reset` edits the draft only (Save still required). |
| **Interval** | `1m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W` for both exchanges (stored in lowercase, e.g. `1h`) |
| **Default** | `Binance`, `1m`, no indicators selected |
| **3 EMA** | EMA 13, 21, 35 — all intervals |
| **2 EMA** | EMA 100 and EMA 200 together — all intervals (independent of 3 EMA) |
| **Daily VWAP** | `1m`–`1D` (not `1W`) |
| **Weekly VWAP** | `1m`–`1D` (not `1W`) |
| **Monthly VWAP** | `4H`, `1D` only |
| **Quarterly VWAP** | `4H`, `1D` only |
| **Yearly VWAP** | `1D`, `1W` only |
| **Aggregated Liquidations** | Binance USD-M `BTCUSDT` live `forceOrder` liquidations, default **OFF**. The indicator is available on **both** candle charts and its menu row always states the source: **`Aggregated Liquidations · Binance data`** (`MARKET_INDICATOR_DATA_SOURCE`); enabling it on a Hyperliquid chart still reads only Binance USD-M liquidations, and its pane shows a status dot (green dot live, grey ring syncing, red cross stale). Renders a dedicated pane: long liquidations red `#EF4444`, short liquidations green `#22C55E`, both as positive USD notional. `Position` **Bottom** grows bars upward and **Top** grows bars downward; a candle containing both sides shows both. `Highlight threshold` fades the smaller bars to gray: **Off** (default) colors every bar, **Auto** keeps the largest 10 % of the bars in view colored at any interval, **Manual** keeps bars at or above a USD value; long and short bars count separately. Rebuckets on interval change and never draws outside the loaded candle range. By default the pane shows the liquidations this page has received since it connected (`src/market/liquidationBuckets.ts`) and names that time; there is no older history. In `relay` mode **every interval** reads stored per-interval buckets (`liquidations/buckets`) from your own backend for the loaded candle range and never pages `/liquidations/history`, so a 1m/5m/15m window is no longer truncated to the newest events: at the 20 000-slot cap the pane covers ≈13.9 days at 1m and ≈69.4 days at 5m, narrowed client-side to the newest slots with an explicit coverage notice beyond that. The pane refreshes every **5 s** so the newest (still filling) bucket stays current, and only the buckets inside the time scale's visible range are projected on each paint. In `relay` mode history is the SQLite store (live collection plus the optional parquet import); Binance `forceOrder` snapshots are **not** a complete market-wide liquidation total. Source `Hyperliquid`/`Both` are visibly disabled in V1. Settings persist per widget as `0xdeck-widget-liquidations-settings`. |
| **Indicators menu** | Rows are grouped under headings. A row that does not work on the chart's interval is off and names the intervals it works on. The menu is as tall as the window allows; an arrow at its bottom edge shows that more rows are below |
| **Indicator interaction** | Clicking an overlay indicator or indicator pane (3 EMA / 2 EMA / daily–yearly VWAP / rolling VWAP / RSI / Aggregated Liquidations) selects it with on-chart feedback (a halo stroke in the indicator's own color, or a pane rim for Aggregated Liquidations); double-click still opens its settings; `Esc` or a press elsewhere on the chart clears the selection. Selection is transient UI state and never changes the saved styling. |
| **Liquidation Levels** | Live **open-position liquidation prices** from MarketLens' public Hyperliquid L4 `liquidations` stream, default **OFF**, enabled from the existing **Indicators** menu as **`Liquidation Levels · Hyperliquid data`** — available on both candle charts, with the data still coming only from the L4 feed. Bars are anchored to the candle pane's right edge and extend **left** at their liquidation price: gray by default, and in their side color (long green `#22C55E`, short red `#EF4444`) from the **Filter (USD)** setting up (default 1,000,000), both sides on one shared magnitude scale (default max bar width 10 % of the pane). The cumulative line stays gray. All these colors can be changed in the settings. It is a **current** profile, not executed liquidation history; an on-chart dot shows its feed state (green dot live, grey ring syncing, red cross stale or offline). Bars follow the candle price scale through pan, zoom, fractional offsets, resize, pane reorder and manual price-range drags, never add a price scale, autoscale or candle data. |
| **Stop Loss Levels** | Live **resting stop-loss orders** at their trigger price, default **OFF**, on both candle charts as **`Stop Loss Levels · Hyperliquid data`**, from the same MarketLens L4 family (`tpsl/BTC`, channel `stop_losses`). Shares the TPSL socket with Take Profit Levels, so enabling both opens **one** connection. Bar length is the **position-covered** size: a whole-position order (`size 0`) uses the position it would close, a fixed order uses `min(order size, position)`, and an order with no covered position paints nothing. Sides read **closes long (sell)** green / **closes short (buy)** red — the source signs the closing order, not the position. Hover separates the two order kinds instead of printing one misleading total: fixed-size orders show their requested size, whole-position orders show the position they would close, uncovered orders are counted separately, and the price band, covered bar size, source and freshness stay visible. |
| **Take Profit Levels** | The same profile for the `take_profits` channel, available on both candle charts as **`Take Profit Levels · Hyperliquid data`**, independently toggleable, styled and persisted (`0xdeck-widget-take-profit-levels-settings`). Trigger orders are waiting orders, not fills: the bars are not guaranteed executable liquidity and no cross-type scale is claimed (each profile normalises its own largest row). |
| **Initial history** | Two separate numbers: the chart **loads** at least **500** candles of history when available (older pages of 500 load as you scroll back), and **shows** the **last 120** of them on first open. Coming back later, a chart you left on the newest candle opens on the newest candle with the same zoom, and a chart you left scrolled into history opens on the same time window; a manual price scale left on the newest candle switches to autoscale if the first fresh price is outside it. Active indicators preload their own warmup history automatically (EMA 100/200 target 1,000 bars, anchored VWAP back to its anchor) without requiring a viewport scroll. |
| **1W history** | If the selected exchange has fewer than 500 weekly candles, all available history is used |
| **Scroll left** | Older candles load on demand from the selected exchange (`/klines/history`) |
| **Mouse navigation** | Left-drag pans, wheel zooms, touch pinch/drag works, dragging the time or price axis scales that axis, and double-clicking an axis resets it. On the **candle pane**, right-button press-and-hold then drag scales **time and price together around the pressed chart point**: horizontal movement changes only the time scale (drag **right** → wider candles / fewer bars, drag **left** → narrower candles / more bars), vertical movement changes only the candle price range (drag **up** → taller candles / smaller price span, drag **down** → shorter candles / larger price span), and a diagonal drag applies both continuously. Scaling starts after the shared click/pan movement tolerance (`pointerMovementWithinClickTolerance`, 4 px), so a right click without moving changes nothing. The time and price under the original press stay at the same screen position (within rendering tolerance) instead of jumping to the chart center or the latest bar. Horizontal-only dragging never disables candle-price autoscale; vertical dragging enters the existing manual candle price-range mode through the public API, and the result is captured by the existing per-widget/per-interval viewport (`0xdeck-widget-market-chart-viewports`) and survives reload. The gesture is bound to the candle pane by series identity, so it follows pane reorder and never applies to the RSI or Aggregated Liquidations panes, and it never selects, moves, creates, deletes or edits a chart object. Because Chromium on macOS/Linux requests the native context menu on right-button press (before movement can be measured) and Chromium on Windows requests it on release, that menu is suppressed on the candle pane while a right-button gesture is pending or active and for the short `RIGHT_DRAG_CONTEXT_MENU_TAIL_MS` window (750 ms) after a drag ends; every other pane and widget keeps the native menu, and releases/cancels/lost capture always end the gesture cleanly. Implementation: `src/market/rightDragChartScaling.ts` (pure range/anchor math) + `src/market/rightDragChartScalingPointer.ts` (pointer lifecycle). |
| **Hyperliquid history limit** | Hyperliquid serves only the **most recent 5000 candles per interval**. Pagination is clamped to that horizon and an explicit "older data is unavailable" notice appears instead of substituting Binance data. Older anchored drawings/indicators may therefore remain partially unmet. |
| **Price tick / FRVP** | FRVP uses the selected exchange's price increment: Binance `0.1`, Hyperliquid 5 significant figures (≈`1` at BTC ~80k). Hyperliquid source intervals are provider-aware (including native `3m`); a profile range older than the provider's history window shows an explicit "history unavailable / available from" notice instead of an empty profile. |
| **Rolling VWAP** | Overlay instances (not a single on/off toggle). Add, enable/disable, open settings, or delete from the indicators menu. Settings cover fixed/auto period, min bars, standard-deviation multipliers and bands, per-band color, opacity, width (1–4 px) and `Line`/`Dot`, center-line color, opacity, `Line`/`Dot` and its own independent width (an instance saved before per-band widths inherits its stored line width), plus the existing shared band background fill color/opacity. Persisted per panel as `{ id, enabled, settings }[]` under `0xdeck-widget-rolling-vwap-instances`. `0xdeck-widget-rolling-vwap-settings` is legacy (read when migrating a pre-instance overlay; not written on save). The native centre line keeps its last-value label and price line, while the six band outlines and three fills render from one series primitive per instance — click/double-click, per-band halo, settings, hide/show/delete and persistence behave exactly as before. Renders only when its effective window fits the chart interval: 1D→1m, 1W→5m, 2W→15m, 1M→30m, 3M→1H, 6M→2H, 1Y→4H; longer windows are unsupported. |
| **Tools** | Header **Tools** menu when `headerSettings.tools` is true: **Fixed Range Volume Profile**, **Rectangle / Box**, **Line**, **Anchored VWAP**. FRVP instances persist (`0xdeck-widget-fixed-range-vp-instances`) and can be deleted from the menu. Their settings dialog groups row count, max bar width (% of the selected range), centered bar height (% of each price row), and per-direction up/down color + opacity under **Profile bars**; width/height are display-only, while row count (1–500) recomputes the profile bins. The legacy missing-field appearance is exactly 1/6-of-range maximum width at 100% row height. Rectangles persist (`0xdeck-widget-rectangle-instances`); create from the menu, select/move/resize on chart, lock/unlock, delete, and set fill (default `#A3A3A3` at `25%` opacity). Lines persist (`0xdeck-widget-line-instances`); create, select/move/resize, lock/unlock, delete, and style color, opacity, width and line type. Anchored VWAP drawings persist (`0xdeck-widget-anchored-vwap-instances`); place the anchor from the menu, drag it, lock/unlock, delete, and style the VWAP line plus three standard-deviation band pairs (upper/lower color and opacity, per-pair width and line type, optional band fill). A deleted drawing comes back with `⌘Z` / `Ctrl+Z`, **Undo** on the chart or **Undo delete** in the Tools menu. |
| **Chart note** | The note icon next to the **Chart settings** gear opens a small note pad for that chart; hovering it shows the note without a click. Text saves as you type; drag the bottom-right corner to resize it. A dot on the icon marks a chart that has a note. A clone starts without one. |
| **Clone chart** | The chart's **Chart settings** gear → **Clone chart** opens a copy in the same workspace: same size, settings, drawings and viewport (not its note), directly below the original or in the first free spot further down. The two charts are independent afterwards. A failed storage write opens no clone. |
| **Wallet control** | The chart's **Chart settings** gear → **Wallet**. It picks the wallet **exchange** (`Hyperliquid` default / `Lighter`) and the wallet **address**, validates it with a readable error, and belongs to that chart only (`0xdeck-widget-position-wallets`). A chart without its own wallet starts from the former global one (`0xdeck-position-wallet`), and the wallet is independent of the panel's candle exchange. A Lighter wallet that owns several accounts must name the account there (no arbitrary pick, no mixing); a wallet with no Lighter account or no BTC position is a legitimate empty state. |
| **Account markers** | Wallet-scoped, default **OFF**. Toggle **Position Markers** in the existing **Indicators** menu (per widget, persisted as `0xdeck-widget-market-position-markers`) to render side-only markers on the existing candlestick series via `createSeriesMarkers`: buy fills → one green/up-token upward arrow, sell fills → one red/down-token downward arrow, at most one per side per candle bucket (max 2 markers). Arrow size is user-adjustable: the gear on the **Position Markers** row opens **Position Markers settings**, whose **Marker Size** slider runs **0.5×–3×** in **0.25** steps with default **1×** (`×` = the chart library's marker size); `Save` persists it, `Cancel`/`X`/`Esc` discards it. The same key stores `{ enabled, size }` per widget, and a legacy boolean record is migrated (toggle kept, size ⇒ `1×`). Size is presentation-only: color, shape, position and the one-marker-per-side-per-bucket rule never change. Hovering a candle lists every individual fill (time, side, price, size, position). No wallet connection, signature, API key or trading permission. Markers re-bucket on interval change, stay hidden outside loaded history, and never touch candle, indicator, VWAP, FRVP or drawing data. Account fills load only while the toggle is ON. |
| **Wallet sources** | **Hyperliquid**: fills page through `userFillsByTime`; a wallet with more fills than one read allows (5 pages of 2000, oldest first) names the time after which markers can be missing. A wallet without BTC fills in the loaded range says so on the chart, for both exchanges. Each panel keeps its own range-scoped Hyperliquid history request (unchanged, pre-existing behavior); only the live fills relay is shared per account. A wallet or exchange switch re-requests that panel's range for the new wallet even when the candle window did not move. **Lighter**: trades are read from the public `/api/v1/trades?account_index=…&market_id=1` (100 per page, cursor) and merged/deduped by trade id; the public API exposes at most the ~3000 most recent trades per account, and the panel says so instead of presenting that window as complete history. Every mounted panel shares one Lighter session (one discovery, one history walk, one 12 s newest-page poll) — a wallet/exchange switch clears the old fills, aborts in-flight requests and releases the session. A transient start failure (network/429/5xx) retries with capped backoff (1 s → 30 s) while the error stays visible. The account's BTC position is not part of the marker feed: the wallet menu checks it on open/save (and after choosing another Lighter account) and shows “No open BTC position” as a legitimate empty state. |
| **Persistence** | Per-chart Position Markers wallet and candle colors, exchange, interval, indicators, liquidation settings, rolling VWAP, drawings and workspace layout survive refresh (see [AGENTS.md](AGENTS.md) persistence keys) |

</details>

<details>
<summary>Project layout and key files</summary>

## Project layout

```
src/
  App.tsx                  Shell, grid, header
  panels.ts                Widget catalog + instance ids
  api/client.ts            Market data reads (exchange or backend)
  *Panel.tsx               Widget bodies
backend/
  app/                     FastAPI + DuckDB
docs/                      Guides (see docs/README.md)
```

## Key files

| File | Role |
|------|------|
| `src/layoutStorage.ts` | Workspace layout persistence (app adapter over `src/lib/workspaceStorage.ts`) |
| `src/lib/workspaceStorage.ts` | Pure workspace persistence core (grid migration, restore/patch, load/save) |
| `src/lib/workspaceScope.ts` | Fallback active-workspace accessor for workspace-scoped storage keys (mounted widgets pass their workspace id explicitly) |
| `backend/.canvas-state.json` | Parquet folder path (gitignored) |

</details>

## Credits

| Project | Role | License |
|---------|------|---------|
| [TradingView Lightweight Charts™](https://www.tradingview.com/lightweight-charts/) by [TradingView](https://www.tradingview.com/) | Perp Chart candles; its attribution notice is in the app under **About → Credits** | [Apache 2.0](https://github.com/tradingview/lightweight-charts/blob/v5.2.0/LICENSE) |
| [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) | Draggable, resizable widget grid | MIT |
| [shadcn/ui](https://ui.shadcn.com) | UI components | MIT |
| [Koalafied VWAP D/W/M/Q/Y](https://www.tradingview.com/script/Cnk6E8IO-Koalafied-VWAP-D-W-M-Q-Y/) by TJ_667 | Origin of the session VWAP calculation (`src/market/dailyVwap.ts`, `src/market/weeklyVwap.ts`) | [MPL 2.0](https://www.mozilla.org/MPL/2.0/) |
| [LiquidityMapperFast](https://github.com/Karlheinzniebuhr/LiquidityMapperFast) by Karl | Look, colors and brightness rule of the order book lanes of **15min Binary Zoom** (`src/lib/binaryLevelLanes.ts`, [license text](docs/licenses/LiquidityMapperFast-MIT.txt)) | MIT |
| [liveline](https://github.com/benjitaylor/liveline) by Benji Taylor | Live price line of **15min Binary Wide** and **15min Binary Zoom** (`src/BinaryWidePanel.tsx`), with a local patch in `patches/` | MIT |

See `package.json` for the full dependency list. Third-party packages keep their original licenses. The published site lists the licenses of everything it ships at [third-party-licenses.txt](https://0xviz.github.io/third-party-licenses.txt) (also under **About → Licenses**); the build writes it from the bundle plus [a hand-maintained supplement](docs/licenses/third-party-supplement.md).

## License

0xViz is available under the [MIT license](LICENSE). Files with their own license notices retain those licenses. See [Credits](#credits). Notices for code that only earlier versions contain are in [earlier versions](docs/licenses/earlier-versions/).
