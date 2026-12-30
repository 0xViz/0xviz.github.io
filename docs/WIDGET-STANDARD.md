# Widget Standard (normative)

Rules for adding a widget to 0xViz. For step-by-step wiring, see [WIDGET-GUIDE.md](./WIDGET-GUIDE.md). For a copy-paste starting point, see [../templates/widget/README.md](../templates/widget/README.md).

---

## WidgetDefinition

Every template is one entry in `src/widgets/registry/definitions.tsx` with these fields:

| Field | Requirement |
|-------|-------------|
| `id` | Stable template id (kebab-case); used as instance id prefix |
| `title` | Add widget menu label |
| `description` | Short hint in catalog / docs |
| `hideHeaderTitle` | Optional; `true` omits the static title label from the panel header. `title` still labels the Add widget menu and the close button. |
| `category` | Optional group in the widget gallery: `charts`, `btc-15m` or `general` (the default). Its drawing is an entry in `src/WidgetPreview.tsx`; without one the card shows an empty panel |
| `bare` | Optional; `true` renders the body alone: no panel, header or resize edges, above all panels, not in the gallery. The body brings its own `.panel-drag-handle`; right-click moves or removes it. Used by Widget Button |
| `component` | React body implementing `WidgetInstanceProps` |
| `headerSlot` | Optional; `true` adds an empty header slot that the widget fills through a portal (`src/lib/panelHeaderSlot.ts`), with its controls inside `.panel-controls`. Used by Notes, Stat Card, BTC 15m Odds and BTC 15m Watchlist. |
| `grid` | Default position and **minimum** size (`minW`, `minH`) |
| `openSize` | Optional `{ w, h }` for a panel added from the Add widget menu; without it the minimum size. A new panel takes the first free place from the visible part of the workspace down and is scrolled into view (not while Screen Lock is on) |
| `headerSettings` | Which header controls this widget supports (see below) |
| `stateScope` | `'instance'` or `'workspace'` |
| `data` | Data mode metadata (see below); does not fetch by itself |

---

## Identity and instances

- **`id`** is the template id only (e.g. `notes`, `my-tool`).
- **Runtime instance id** = `{templateId}-{randomSuffix}` (see `createPanelInstance()` in `panels.ts`).
- **Per-instance state** (settings, layout slot) is keyed by **`panelId`** (the instance id).
- Use **`stateScope: 'workspace'`** only when state is intentionally shared across all instances (e.g. Notes workspace). Default is **`'instance'`**.

---

## Layout

- `grid` defines default placement and minimum dimensions on the lg grid (36 columns).
- The widget **body must not** render the outer Card, title bar, close button, drag handle, or resize chrome — `App.tsx` owns the shell.

---

## Header settings

- **`headerSettings` in the registry is the single source of truth** for which header fields appear.
- Do not enable a field the body does not support.
- Perp Chart registers exchange, interval, indicators, and tools via **`useMarketWidgetSettings`**.
- `PanelHeaderControls` renders the shared header in the order Exchange | Interval | Indicators | Tools | Chart settings | Chart note. Perp Chart sets `hideHeaderTitle` so the static title label is not rendered; the row starts with the Exchange dropdown and the close button stays right-aligned.

| Field | Meaning |
|-------|---------|
| `exchange` | Market exchange picker (Perp Chart: Binance, Hyperliquid) |
| `interval` | Candle interval (`1m`, `5m`, `15m`, `30m`, `1h`, `2h`, `4h`, `1d`, `1w`) for live market widgets |
| `indicators` | Market indicator multi-select (Perp Chart; availability is interval-specific) |
| `tools` | Chart tools menu (Perp Chart: FRVP, rectangle/box, line, anchored VWAP) |

---

## Data modes (`data`)

| `kind` | Meaning |
|--------|---------|
| `none` | No backend/stream queries declared |
| `rest` | REST queries only; `queries: readonly WidgetDataQuerySource[]` |
| `stream` | Live channel only; **`channel: string`** required |
| `query-and-stream` | REST `queries` + **`channel`** or **`channels`** |

**REST query sources** (metadata labels; hooks fetch today via `api/client.ts`):

- `candles` — BTC perpetual klines, read from the exchange by default and from `/api/market/…/klines` with `VITE_MARKET_DATA_SOURCE=relay`

**Stream:** `channel` or `channels` name the feed; they match the backend's `/api/ws/{channel}` (see `src/widgets/stream/`). **Perp Chart** (`btc-perpetual-chart`) uses `query-and-stream`: REST klines + context endpoints for VWAP, fixed-range volume profile source (`/klines/volume-profile`), and one WebSocket relay channel per interval (`binance.usdm.btcusdt.kline.{interval}`), shared by every instance that renders it (one live connection per channel, never one per panel). Indicator availability is interval-specific (see README Perp Chart section). Instance interval, indicators, rolling VWAP, and drawing tools persist via the `0xdeck-widget-market-*` and related keys in [AGENTS.md](../AGENTS.md).

---

## Data states

- **Non-ready** (`WidgetDataNotReadyState`: `loading`, `error`) → **`WidgetDataStateView`** with optional `loadingFallback`.
- **`ready`** content is rendered only in the widget component.
- **Do not** show mock or placeholder market data as a fallback when real data is unavailable.

Non-data widgets (`data.kind: 'none'`) do not require `WidgetDataStateView`.

---

## Persistence

- Instance settings use existing storage keyed by **`panelId`** (`0xdeck-widget-market-intervals`, etc.).
- **New** workspace keys must use the **`0xdeck-`** prefix.
- **Changing a template `id`** breaks saved layouts and stored settings that reference old instance prefixes — treat `id` as stable.

---

## Definition of Done

- [ ] `WidgetDefinition` added to `definitions.tsx`
- [ ] Body component (`WidgetInstanceProps`); no duplicate shell
- [ ] `headerSettings` match actual header registration
- [ ] `data` metadata matches real hooks (when added)
- [ ] Data widgets use `WidgetDataStateView` for non-ready states
- [ ] Instance state keyed by `panelId`; `stateScope` correct
- [ ] `npm run build` and `npm run lint` (no new lint debt)
- [ ] [WIDGET-GUIDE.md](./WIDGET-GUIDE.md) or this doc updated if behavior is non-obvious
