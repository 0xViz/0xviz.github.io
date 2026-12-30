# Next Steps

## Goal

Make 0xViz a market research workspace canvas where users can combine built-in panels and custom widgets.

## Done

1. Local Python backend — FastAPI ✅
2. Widget catalog — Notes, Market Times, Stat Card, BTC 15m Odds, BTC 15m Watchlist, BTC 15m Cheapest Pair, BTC 15m Up vs Down, BTC 15m Orderbook, 15min Countdown, 15min Binary Wide, 15min Binary Zoom, Perp Chart ✅
3. Multi-instance widgets ✅
4. Custom widget path — [templates/widget/](../templates/widget/README.md), [WIDGET-GUIDE](./WIDGET-GUIDE.md), [WIDGET-STANDARD](./WIDGET-STANDARD.md) ✅
5. Perp Chart — REST + WebSocket klines, indicators, rolling VWAP overlays, FRVP / rectangle / line / anchored VWAP tools ✅
6. Workspace screen navigation — `m` then `1`–`9`, plus a global Screen Lock (ON/OFF) toggle in the right-side bar ✅

## Remaining

| Priority | Task |
|----------|------|
| 1 | Additional live widgets beyond Perp Chart (generic stream wiring for custom panels) |

## Optional polish

- Widget gallery / example workflows
- Bot monitor widget example
- Strategy notebook widget
