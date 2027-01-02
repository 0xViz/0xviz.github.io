# Widget guide

To add another copy of an existing panel, use [Add widget](USAGE.md#build-your-workspace). To create a new type, work in a source checkout. The [widget standard](WIDGET-STANDARD.md) defines the contract. The [starter](../templates/widget/README.md) supplies the exact registration example.

## Add a new widget

**First milestone** — add **My Widget** twice, see a different ID in each body and keep both positions after reload. No provider, backend or custom header is needed.

1. Follow [local setup](../CONTRIBUTING.md#set-up). Agents should read [working boundaries](../AGENTS.md#working-boundaries) and confirm the authorized change before editing or running anything.
2. Choose a stable ID. The example uses `my-widget`. Check the [registry](../src/widgets/registry/definitions.tsx) for duplicates and [ambiguous prefixes](WIDGET-STANDARD.md#identity-and-instances).
3. Follow the [starter steps](../templates/widget/README.md#steps) to copy the body, rename the export and register it once. Keep the starter’s instance label visible for the first check.
4. In the local build, choose **Add widget → My Widget** twice. Move one, reload, close one and try **Reopen closed My Widget**. Compare IDs as well as appearance. See the [expected results](../templates/widget/README.md#check-the-result).
5. Once the two instances are independent, replace the sample body. For a [local clock](../CONTRIBUTING.md#example-of-a-scoped-widget-contribution), follow [15min Countdown](../src/CountdownPosterPanel.tsx). Keep time calculations in a [pure helper](../src/lib/countdownPoster.ts) and clean up the timer on unmount. For a data panel, follow [Stat Card](#trace-a-live-widget).
6. Update the relevant usage and development references. Apply the [definition of done](WIDGET-STANDARD.md#definition-of-done) to the actual change. Record unverified steps explicitly.

## Anatomy

| Follow the action | Where it happens |
| --- | --- |
| Define one type | [Definitions](../src/widgets/registry/definitions.tsx) supply `WidgetId`, the body and its metadata. [Types](../src/widgets/registry/types.ts) define the props and fields. |
| Pick a type | [Add widget](../src/WidgetSelect.tsx) reads the registry. [Gallery](../src/WidgetGallery.tsx) filters out bare entries and groups the rest. [Preview](../src/WidgetPreview.tsx) draws a static card or a generic outline. |
| Create an instance | [Panel helpers](../src/panels.ts) derive `PANEL_CATALOG`, create the instance and set layout `i` to its ID. [Placement](../src/lib/placePanel.ts) searches for free space. |
| Render a body | [App](../src/App.tsx) resolves the definition and passes `panelId` and `headerSettings` to its component. The shell supplies normal panel controls. |

A normal addition needs no new route, hand-maintained ID union or branch in the shell. When porting a widget, bring its body and reusable calculation logic. Leave the previous application’s window controls, global data clients and storage assumptions behind.

## Widget instances

Choose who owns each value before choosing storage.

| Value | Pattern |
| --- | --- |
| A temporary hover or draft | Keep it local to the mounted body. It may disappear on a workspace switch. |
| One panel’s exchange | Read [Stat Card settings](../src/statCardSettings.ts) through [usePanelSetting](../src/hooks/usePanelSetting.ts) with `panelId`. Sanitize stored data and update that record only. |
| Files shared by Notes panels | Pass the rendered [workspace ID](../src/context/workspaceScopeContextValue.ts) to the [notes session](../src/lib/notesSession.ts). Keep tab selection per panel. |
| A shared market feed | Share by channel or request identity. Keep the panel’s own controls and selected source separate. |

## Trace a live widget

Follow **Stat Card** from the exchange selector to the last unsubscribe.

1. The [definition](../src/widgets/registry/definitions.tsx) declares candle queries and possible ticker channels. [StatCardPanel](../src/StatCardPanel.tsx) reads the selected exchange and renders its picker in the panel’s header slot.
2. The panel keys its reading by exchange. A change mounts a fresh reading, so the previous exchange’s value cannot label the new one.
3. [useBtcPriceStat](../src/hooks/useBtcPriceStat.ts) subscribes to `perpTickerChannel(exchange)`. When the connection opens, it requests recent history through a cache shared for ten seconds per exchange. [perpTicker](../src/market/perpTicker.ts) supplies the direct provider paths.
4. Live events update the price, change and trend. [Trend helpers](../src/lib/statTrend.ts) merge late history with points already received. If history fails, the line can grow from live points.
5. Before the first reading, the body shows loading or a connection error. After a reading, the status distinguishes live from reconnecting. Cleanup ignores late history and calls the returned unsubscribe function.
6. With two cards on one exchange, closing one should leave the other live. Changing the second to another exchange should release the old subscription if no other consumer remains. Compare the [Stat Card scenarios](../e2e/stat-card.spec.ts) and [subscription tests](../src/lib/streamSubscriptionRegistry.test.ts).

### WebSocket stream foundation

Use an existing hook or feed when its semantics match. For a channel, [subscribeWidgetStream](../src/widgets/stream/sharedClient.ts) routes the request. The [shared hub](../src/lib/streamSubscriptionRegistry.ts) distributes messages and connection state. Keep the unsubscribe function for each subscription.

Perp Chart reads [history](../src/api/client.ts) and subscribes to the selected exchange and interval. Candle streams go direct by default. With `VITE_MARKET_DATA_SOURCE=relay` they use the [backend](../backend/README.md) through `/api/ws/{channel}`. In both modes, candles missed during an interruption are read before live ones resume ([relay](../src/market/relayKlineStream.ts), [direct](../src/market/directKlineStream.ts)). Tickers and trade streams remain direct. [Liquidations](../src/market/liveLiquidations.ts) start when the page connects; only relay mode has stored ones.

## Built-in widgets

| Widget | Registry ID | Implementation to follow |
| --- | --- | --- |
| Notes | `notes` | [Shared files, panel tabs and header slot](../src/NotesPanel.tsx) |
| Market Times | `market-times` | [Exchange session calculations](../src/lib/marketSessions.ts) |
| Perp Chart | `btc-perpetual-chart` | [Candles, indicators, drawings and account markers](../src/BtcPerpetualChartPanel.tsx) |
| Stat Card | `stat-card` | [Exchange picker and shared price feed](#trace-a-live-widget) |
| BTC 15m Odds | `polymarket-odds-card` | [Polymarket and watchlist sources](../src/hooks/useBtc15mOdds.ts) |
| BTC 15m Watchlist | `btc-15m-watchlist` | [Shared round feed](../src/market/btc15mWatchlistFeed.ts) |
| BTC 15m Cheapest Pair | `btc-15m-cheapest-pair` | [Market selection and pair calculation](../src/market/btc15mMarkets.ts) |
| BTC 15m Up vs Down | `btc-15m-up-down` | [Bars from watchlist readings](../src/Btc15mUpDownPanel.tsx) |
| BTC 15m Orderbook | `btc-15m-orderbook` | [Book per market](../src/market/btc15mOrderbookFeed.ts) and [size estimate](../src/market/orderbook.ts) |
| 15min Countdown | `countdown-15m` | [Clock and display](../src/CountdownPosterPanel.tsx) |
| 15min Binary Wide | `binary-wide-15m` | [Round feed per exchange](../src/market/binaryRoundFeed.ts) |
| 15min Binary Zoom | `binary-zoom-15m` | [Fixed-window variant of Wide](../src/BinaryWidePanel.tsx) |
| Widget Button | `widget-button` | [Bare control that opens the gallery](../src/WidgetButtonPanel.tsx) |

## Troubleshooting

| Symptom | First place to look |
| --- | --- |
| The entry is missing | Check the running checkout, named import and registry entry. The hosted site has its own build. |
| The wrong body opens | Compare template IDs with the [instance resolver](../src/widgets/registry/index.ts). |
| The panel opens too small | Compare `openSize` with `grid.minW` and `grid.minH`. |
| The picker is missing | Check the [header conditions](WIDGET-STANDARD.md#header-settings) and the mounted registration or portal. |
| The second panel changes the first | Check for a shared settings key without `panelId`. Check workspace scope for deliberately shared content. |
| A live panel looks local in the registry | Trace its hook. Round-specific feeds can have [no static channel declaration](WIDGET-STANDARD.md#data-modes). |

Standalone file import and the MCP creation flow are [future goals](product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget). A developer and a coding agent use the same source path today.
