# Product positioning

> **0xViz is a browser-first, open-source workspace for crypto market research.** Arrange live charts, market data and notes on your own canvas. Developers can add reusable widgets through the project’s registry.

[Open 0xViz](https://0xviz.github.io/) · [Use the workspace](USAGE.md) · [Build a widget](WIDGET-GUIDE.md#add-a-new-widget) · [Product vision](product/PRODUCT-VISION.md) · [Roadmap](NEXT-STEPS.md)

## What makes the workspace useful

A trader following a 15-minute BTC market might want a large countdown beside a price chart. A researcher looking back at the same period might want two charts at different intervals and a note. In 0xViz, each can keep a separate workspace and choose which panels deserve the most space.

The canvas is the starting point. **BTC is the focus of the current market widgets.** A widget can work without market data. For example, the [15min Countdown](README.md#widgets-at-a-glance) uses the clock on your device.

### Try a two-chart workspace

1. Open 0xViz. Your first workspace starts with **Perp Chart** and **Notes**.
2. On the first chart, select Binance and `15m`. Use **Add widget** to add a second **Perp Chart**. Select the same exchange and `1H` on the second chart.
3. Place the two charts side by side and write down what you see in **Notes**. Change the interval of one chart while keeping the other as a reference.

Use **+ → Empty workspace** to start another workspace with an empty canvas. See [workspace controls](USAGE.md#build-your-workspace) and [chart settings](USAGE.md#use-the-chart) for the full interaction.

## Who can do what today?

| Audience | Current path | Scope |
| --- | --- | --- |
| Traders and researchers | [Follow a 15-minute round](USAGE.md#follow-a-15-minute-round), compare charts or inspect trades for a public address. | Market research and read-only observation. Order entry, signing and custody are outside official support. |
| People who customize their screens | Add built-in widgets, change colors, resize panels and save several workspaces. | The available controls depend on the widget. The gallery in **Widget Button** shows built-in choices. |
| Developers and people using coding agents | Start with the [widget template](../templates/widget/README.md) and follow the [widget standard](WIDGET-STANDARD.md). | Add the component and its registry entry to a source checkout, then build the project. An agent can help with that same process. |

## What reusable means

A widget definition describes a type of panel. Every time you add a **Perp Chart**, 0xViz creates an instance with its own identity, grid position and chart settings. The same definition can serve both charts in the example. Some data is shared deliberately, such as note content within a workspace.

For contributors, the [registry](../src/widgets/registry/definitions.tsx) describes the component, layout, controls and data needs. The workspace shell handles placement. A developer can bring a panel body and supporting logic from another project and adapt them to the [widget contract](WIDGET-STANDARD.md#widgetdefinition). The [widget guide](WIDGET-GUIDE.md#add-a-new-widget) walks through registration.

## What users should know

- **Access.** Open the browser app without a 0xViz account or a connected wallet. Live prices depend on the relevant external providers. The default chart path works without installing the optional local backend.
- **Source.** Perp Chart offers Binance USD-M and Hyperliquid BTC perpetual candles. Check each series separately. For example, Aggregated Liquidations uses Binance data even on a Hyperliquid chart. [Perp Chart details](../README.md#perp-chart-widget)
- **Public addresses.** To see an account’s trades on the chart, choose a public Hyperliquid or Lighter address under **Chart settings → Wallet** and enable **Indicators → Position Markers**. A sample address may already be selected. Each arrow shows whether the selected account bought or sold. It does not say whether a trade opened or closed a position. Entering the address gives you read-only access to public data.
- **Ownership.** Workspaces, drawings, settings and notes stay in this browser. Moving to another device requires a backup. Restoring replaces the target browser’s saved data. Backups may include notes and wallet addresses, so keep them private. [Backup guide](USAGE.md#keep-your-work-safe)

## How to describe the direction

Lead with what people can arrange in their workspace. Explain modularity with the two-chart example. For developers, show the component and registry path. When describing a specific data series, name its venue, market and limits.

The [vision](product/PRODUCT-VISION.md) extends that model to [open, independently verifiable data](product/PRODUCT-VISION.md#open-data-philosophy) and a broader set of [crypto and onchain markets](product/PRODUCT-VISION.md#markets-and-sources). Its [widget creation goal](product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget) is a standalone file that someone can write by hand or describe to an agent using 0xViz MCP tools, then load in the browser. Both routes would use the same documented contract.

Describe **AI-native widget development**, file import and a personal widget library as future goals. For approved work and its status, consult the [roadmap](NEXT-STEPS.md). Earlier feature and documentation suggestions are tracked there under [decisions](NEXT-STEPS.md#decisions) and in the [earlier roadmap](NEXT-STEPS.md#earlier-roadmap).
