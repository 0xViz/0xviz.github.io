# Using 0xViz

Open [0xviz.github.io](https://0xviz.github.io/). You need no account; everything you set up is saved in this browser.

## Build your workspace

- **Add a panel:** the **Add widget** button at the top right. There are thirteen widgets: **Notes**, **Market Times**, **Stat Card**, **BTC 15m Odds**, **BTC 15m Watchlist**, **BTC 15m Cheapest Pair**, **BTC 15m Up vs Down**, **BTC 15m Orderbook**, **15min Countdown**, **15min Binary Wide**, **15min Binary Zoom**, **Perp Chart** and **Widget Button**. Each one can be added as often as you like.
- **Add from the canvas:** **Widget Button** is a small button you drag to any place. Click it for a gallery with a drawing of every widget; the one you choose opens in the closest free place. Type to search, use the arrow keys and Enter, or hold Shift to add several. Right-click the button to move or remove it.
- **Move or resize:** drag the panel's header or edges. Without dragging: right-click the header and choose **Move or resize**.
- **Fill the screen:** double-click the header. Double-click again to go back, also below the widgets that were on top of it.
- **Close:** the X in the header. The **Add widget** menu brings it back with **Reopen closed …**, including its settings and drawings.
- **More workspaces:** `+` at the top left. Double-click a workspace button to name it, right-click it to delete or restore one.
- **Screens:** a workspace is nine screens tall. Use **I**–**V** on the right, or press `m`, then `1`–`9`. The lock below them keeps the page on one screen.
- **Colors:** **Choose theme** at the top right. **New theme** makes your own.

## Follow a 15-minute round

**15min Binary Wide** shows the BTC price against the opening price of the current 15-minute round, and the time left. Choose the exchange in its header: Binance (BN) or Hyperliquid (HL). The liquidations are always those of Binance. Hyperliquid gives no past trades, so on the first visit the line starts with one point per minute and gets finer while the widget is open; a reload keeps that detail. The solid line at the live price shows the price and every strip's value now; point anywhere on the past, in the chart or the strips below it, and it shows that moment instead. Its header also has the interval, **Indicators**, **Chart settings** and **Chart note** of a Perp Chart. Double-click a strip below the chart, or the liquidation levels at the price axis, for its settings; drag the top border of a strip to resize it.

**15min Binary Zoom** is the same widget with one fixed time window: the last 16 minutes and the next 8, so the whole round is in view (in a narrow panel 12 and 12). The candle of the current 15-minute round always stands at the live price. The faint gray ones left of it are the rounds before, 15 unless you change the number of candles in the settings of **Volume Profile**, on the same price scale but not on the time axis; a filled one fell. A narrow panel shows fewer. Its header shows no name, only the change in this round. The opening price stands at the start line of the round. Above the vertical line stands the time; point at the past and the price of that moment is added. The time left appears on the end line near the end of the round. The bar at the very bottom is the time left of the round: it starts at the vertical line of the live price, reaches the right edge at the start of a round and shrinks towards that line until it is over, leaving the time that has passed in faint gray. The seconds that are left count down beside the line. It is not on the time axis of the chart. Below the distance from the opening price stands the price of Yes (Up) in the same round on Polymarket. Both always stand above the candle at the live price, higher where the line or an older candle is in the way. The dashed line at the live price runs through to the left edge, so you see where the price is in the volume profile. The bars at the left are that profile of the last 16 15-minute candles (**Volume Profile** in the Indicators menu, where the number can be changed up to 96, for the profile and the candles on the chart together): how much was traded at each price, darker where 68% of the volume was, with the price of the most volume (POC) in orange, or at the edge while it is out of view. It uses the whole height, also beside the indicators below the chart. The lanes beside the price axis show where much is waiting, in line with the chart's prices: on Hyperliquid take profits (TP, dashed), liquidations (LIQ) and stop losses (SL), and in a wide panel also the order book of Binance spot (BOOK). Those three wait for the price to get there; the order book is what buyers (green) and sellers (red) have placed already, and they can take it back at any time. A new wall in it grows to its full strength over 30 seconds, one that is taken back is gone at once. Spot and perpetual prices differ a little, so the walls are moved by that difference. The brighter a row, the more dollars stand there, compared with the other rows around the view; under $10K nothing is drawn. Green rows are orders that buy when the price gets there, red ones sell. Point at a row for its price range and amount. The numbers at the top and bottom are the price, distance and size of the nearest level of at least $100K above and below the price; for the order book, of the largest wall in view. They turn faint while their data is not up to date. They belong to **Liquidation Levels** in the Indicators menu.

## Use the chart

The header of a **Perp Chart** has, from left to right:

| Control | What it does |
|---------|--------------|
| **Exchange** | `BN` Binance or `HL` Hyperliquid |
| **Interval** | `1m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W` |
| **Indicators** | Averages, VWAPs, RSI, liquidations, stop-loss and take-profit levels, Position Markers. A row that is off says which intervals it needs |
| **Tools** | **Fixed Range Volume Profile**, **Rectangle / Box**, **Line**, **Anchored VWAP**, and a list of what you have drawn |
| **Chart settings** | **Candle colors**, **Wallet**, **Clone chart** |
| **Chart note** | A small note for this chart |

- Click an indicator or drawing to select it, double-click it for its settings.
- `Delete` removes the selected drawing, `⌘Z` or `Ctrl+Z` brings it back.
- Right-click and drag scales time and price together. Double-click an axis to reset it.

**See your own trades:** enter a public wallet address under **Chart settings** → **Wallet** (Hyperliquid or Lighter), then turn on **Position Markers** under **Indicators**. The app only reads the address. It cannot trade and never asks for a key.

## Keep your work safe

Your workspaces, drawings and notes exist only in this browser. Clearing the browser's data deletes them, and another browser or computer does not have them.

- **Save a copy:** **Backup** at the bottom right → **Download backup**.
- **Bring it back, or move to another computer:** **Backup** → **Restore from backup…**. It replaces what is in that browser.

A backup contains your notes and wallet addresses, so keep the file private.

## All shortcuts

**About** at the bottom right → **Shortcuts**.
