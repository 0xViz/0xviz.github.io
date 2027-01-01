# Using 0xViz

[Open 0xViz](https://0xviz.github.io/) in a browser. You can start without an account, wallet connection or local server. Live panels need access to their data providers. Your workspace lives in this browser, so [save a backup](#keep-your-work-safe) before clearing site data or changing devices.

[Build a workspace](#build-your-workspace) · [Read a chart](#use-the-chart) · [Follow a 15-minute round](#follow-a-15-minute-round) · [Find a widget](README.md#widgets-at-a-glance)

## Build your workspace

A **workspace** is a canvas. A **widget** is a tool you can add to it more than once. Each copy is a **panel** you can move independently.

### Try a chart and a countdown

1. On a first visit, look for **Perp Chart** and **Notes**. To start fresh without disturbing an existing layout, select **+** at the top left. In the empty workspace, choose **Add widget → Perp Chart**.
2. Choose **BN** for Binance or **HL** for Hyperliquid and set the chart to **15m**.
3. Choose **Add widget → 15min Countdown** at the top right. Move the timer next to the chart. It counts down to the next quarter hour using your device clock.
4. Add **Notes** if needed. Write down the exchange, interval and what you see. Reload in the same browser to find your arrangement again. If a save warning appears, resolve it before reloading.

To compare intervals, add a second Perp Chart and set it to **1H**. Changing its interval leaves the first chart at **15m**. Notes panels in the same workspace share files and content. Each panel keeps its own open tabs and active note.

Add **Market Times** to track exchange sessions and see the countdown to each opening or close. It uses the local clock and needs no market feed.

### Arrange panels

| Goal | Action |
| --- | --- |
| Add a fresh copy | Choose its name in **Add widget**. If it opens below the screen, the page normally scrolls to it. Check **Screen Lock** if the view stays put. |
| Add near a particular spot | Add **Widget Button**, drag it into place and click it. Search the gallery by name, description or group. Use the arrows and Enter to choose. Shift-click to keep the gallery open. Its pictures are illustrations. |
| Move or resize | Drag a panel header or edge. Alternatively, right-click the header, choose **Move or resize** and confirm with **Done**. **Cancel** or Escape discards the draft. Right-click Widget Button for **Move** or **Remove**. |
| Fill one screen | Double-click the header. Double-click again to restore the previous placement. |
| Recover a closed panel | After using **×**, choose **Add widget → Reopen closed …** in that workspace. The menu shows up to five recent closures. Reopening recovers that panel’s settings and drawings. Choosing its regular name creates a new panel. |
| Change colors | Open **Choose theme**. **New theme** starts from the current theme. |

### Workspaces and screens

- Double-click a workspace icon to name it. Right-click to delete a workspace or restore a deleted one. Keep at least one workspace.
- Open two tabs to view different workspaces. Switching in one tab leaves the other on its own workspace. Changes to the same workspace can affect both tabs.
- A workspace spans nine screens. Use **I–V** on the right or press `m` and then `1`–`9`. **Screen Lock** holds the page on one screen while still allowing jumps. Each tab keeps its screen position as you switch workspaces.

## Use the chart

The header of a **Perp Chart** shows the following controls from left to right.

| Control | What it does |
|---------|--------------|
| **Exchange** | `BN` Binance or `HL` Hyperliquid |
| **Interval** | `1m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W` |
| **Indicators** | Averages, VWAPs, RSI, liquidations, stop-loss and take-profit levels, Position Markers. A row that is off says which intervals it needs |
| **Tools** | **Fixed Range Volume Profile**, **Rectangle / Box**, **Line**, **Anchored VWAP**, and a list of what you have drawn |
| **Chart settings** | **Candle colors**, **Wallet**, **Clone chart** |
| **Chart note** | A small note for this chart |

Select a drawing or indicator with one click. Double-click for settings. Delete removes the selected drawing. Use ⌘Z or Ctrl+Z to undo. Drag with the right mouse button to scale both axes, or double-click one axis to reset it.

**Chart settings → Clone chart** copies size, settings, drawings and viewport into an independent panel. The chart note stays on the original.

### Inspect a public address

1. Under **Chart settings → Wallet**, choose Hyperliquid or Lighter and enter a public address. Check the selected address first, since a chart may start with an example wallet.
2. Turn on **Indicators → Position Markers**. The wallet selection belongs to this panel. It is independent of the candle exchange.
3. An upward arrow below a candle groups buys. A downward arrow above it groups sells. Multiple fills on one side of a candle can share one arrow. A buy can open a long or close a short, so the arrow alone cannot tell you which occurred.

Only a public address is needed. The app reads trades without signing orders. Keep private keys and recovery phrases out of the app. A provider receives requests for the address you inspect.

### Check the source

**Live data delayed** at the top of Perp Chart means that no new candle data has arrived for 45 seconds or longer. The message says how long ago the last live update came, so do not read the price as current. It goes away when new data arrives; a new connection alone does not remove it.

Perp Chart uses BTC perpetual candles from Binance USD-M or Hyperliquid. Lighter is available for wallet markers and **Stat Card** prices. **Stat Card** also supports Binance and Hyperliquid and shows the 24-hour change and a one-hour trend.

**Aggregated Liquidations** uses Binance data on either candle exchange. Historical liquidations depend on a separate recording service. Check coverage notices before interpreting a gap. See [chart sources and limits](../README.md#perp-chart-widget).

### How indicators are calculated

Use this to check a value yourself. Candles, trades and liquidations are the exchange’s own records. Except for Aggregated Liquidations, the indicators below are calculated in your browser from candles of the selected exchange, with BTC as the volume unit. The time axis of Perp Chart is in UTC, not in your local time.

| Indicator | Calculation |
| --- | --- |
| VWAP (daily to yearly, rolling, anchored) | Sum of price × volume divided by the sum of volume. The price of a candle is (high + low + close) / 3. A period without volume has no value. |
| When VWAP starts again | Daily at 00:00 UTC, weekly on Monday, monthly, quarterly and yearly on the first day, all in UTC. Anchored VWAP starts at the candle you choose. |
| Rolling VWAP | Uses the candles of a moving time window, at least 10 by default. With **Auto**, the window depends on the interval, for example one hour on `1m` and one day on `15m`. |
| Rolling VWAP Distance | 100 × (close − rolling VWAP) / rolling VWAP, in percent. |
| EMA | Uses closes and the factor 2 / (period + 1). It starts from the simple average of the first closes. |
| RSI | Wilder’s RSI on closes, 14 candles by default. It starts from the simple average of the first changes. |
| Fixed Range Volume Profile | Spreads the volume of each candle evenly from its low to its high. A candle that closed above its open counts as up volume, any other as down. The point of control is the row with the most volume. The value area grows from there until it holds its share, 68% by default. |
| Aggregated Liquidations | The sum of price × quantity in USD of the Binance liquidations in each candle, longs and shorts apart. |

EMA and RSI depend on how much history is loaded, so the oldest values can differ from another site. Missing candles are left out and never filled in with zeros.

## Follow a 15-minute round

Start with **BTC 15m Watchlist**, **BTC 15m Odds** and **15min Countdown**. Choose the same market on the Odds card as the row you are following. Check the venue, target and round time before comparing values.

| Panel | How to read it |
| --- | --- |
| BTC 15m Watchlist | Compare Polymarket, Lighter, Hyperliquid Outfox and Outcome. Up and Down use the midpoint. A spread above 20¢ hides the midpoint. Cost is the combined price of both sides before fees. Vol counts contracts. |
| BTC 15m Odds | Choose one market to see both sides in cents and the time left. On Polymarket the card can show the last trade while the spread is wide, so it can differ from the watchlist. |
| BTC 15m Up vs Down | Compare the split between Up and Down across the open markets. |
| BTC 15m Cheapest Pair | Compares offers across Polymarket, Lighter and Outfox · Chainlink only. Other series use different reference prices. A market whose target is not known yet is left out. The comparison excludes fees and flags a possible delay during the first three seconds below 100¢. |
| BTC 15m Orderbook | Choose a market and side, then enter a contract count to estimate the average price from the visible book before fees. This action places no order. |

### Compare the two price views

**15min Binary Wide** plots BTC perpetual trades from Binance or Hyperliquid against the round’s opening price. Hover over the chart or an indicator strip to inspect a time. Double-click a strip or the liquidation levels for settings. Drag the top of a strip to resize it. Liquidations come from Binance on either exchange. Hyperliquid starts with minute candles for earlier prices. Detail accumulates while the panel is open and survives reloads.

**15min Binary Zoom** uses a fixed window of 16 minutes back and 8 ahead, or 12 on each side in a narrow panel.

- The current candle follows the live price. Earlier candles share its price scale but sit outside the time axis. A filled candle fell. The bottom bar shows elapsed and remaining time. The Yes price comes from Polymarket.
- **Indicators → Volume Profile** controls the profile and candle count. The default is 16 quarter-hour candles, up to 96. The bright area covers 68% of volume. The line marks the price with the most volume.
- **Liquidation Levels** controls the price lanes. TP, LIQ and SL show Hyperliquid trigger levels. A wide panel also shows Binance spot orders in BOOK, adjusted for the difference from the perpetual price. Orders can be withdrawn. Faded labels indicate stale data.

## Keep your work safe

1. Choose **Backup → Download backup** at the bottom right. Keep the file private. It can contain notes and wallet addresses.
2. In the destination browser, choose **Backup → Restore from backup…** and select your file.
3. **Replace overwrites the destination’s saved workspaces, charts, drawings, notes and themes.** Choose **Download current** first to keep a separate copy, or **Cancel** to stop.
4. After the reload, check a familiar workspace, drawing and note before removing any backup.

## All shortcuts

Open **About → Shortcuts** at the bottom right. **About → Credits** lists third-party notices, and **About → Licenses** opens the third-party licenses of the published site. For a new panel type, see [how to build a widget in a source checkout](WIDGET-GUIDE.md#add-a-new-widget). Standalone widget import and MCP-assisted file creation are [product goals](product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget).
