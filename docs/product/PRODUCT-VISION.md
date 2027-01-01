# 0xViz product vision

**Ideal State · v1.0**

This document describes the experience we want to build. Decisions and product principles guide the work. Examples illustrate those decisions, design proposals invite discussion, and the questions at the end remain open. Verify current capabilities separately for each release.

**Proposed description of the ideal product**

> 0xViz is a browser-first, open-source workspace for visualizing open data from crypto and onchain markets. Build and combine widgets your way, with or without AI.

The **workspace and the experience of creating widgets** are at the heart of 0xViz. People should be able to visualize market data on their terms with little effort. A live BTC chart is one tool they might add.

**Modularity is the architectural foundation.** Document what turns a piece of code into a working widget. A developer should be able to read the docs, write a compatible file, import it in the browser and combine it with other components. The entire path must work without AI or MCP.

### Five product principles

| Principle | Design consequence |
|---|---|
| Open Data | People can trace the source and verify the result. |
| Modularity | Independent parts work together through documented contracts. |
| Unlimited Customization | Users choose data sources, calculations, visuals, panel links and layout. |
| AI-Native Development | People can describe the same components in everyday language to an agent they choose. |
| User Ownership | Users can keep, move and selectively share their data, workspaces and tools. |

For **AI-native widget development**, 0xViz tools exposed through the Model Context Protocol (MCP) give agents access to the same rules as developers. The file's conformance determines compatibility.

## Approved priorities

1. **Launch readiness.** Verify what the existing version offers, fix relevant problems and verify the fixes. Keep new features out of this first milestone. The first broad announcement on X should state what users can do today, what they need and where the limits are.
2. **Evolution roadmap.** Before that announcement, publish the verified gaps between today's product and this vision on GitHub, with priorities and dependencies. Continue building toward the vision after the announcement.

A saved note disappearing on reopen would warrant investigation before launch. A future Build with AI flow belongs on the roadmap. These are classification examples. The vision does not set a launch requirement for every feature below.

## Agent-First Repository

**Decision.** A user should be able to give a new agent the repository URL and say “Pick up the next roadmap task.” The agent should find the task, explain why it comes next and proceed within its authority without asking for the project's history.

| Principle | What it means in 0xViz |
|---|---|
| Single Source of Truth | GitHub connects code, decisions and work records. All shareable project documentation should be there by the announcement. |
| Zero-Context Onboarding | From the repository home page, find the purpose, current behavior, goals, architecture and rationale without old chats or personal notes. |
| Agent Independence | Contributors can work alone, in a team or with any agent. The repository supplies the context and criteria needed to demonstrate a correct result. |
| Execution Readiness | A task has a priority, dependencies, scope, first step, acceptance criteria and verification method. |
| Continuous Handoff | Anyone picking up work can see progress, last verification, blockers and where to resume. |
| Living Documentation | Behavior, architecture or process changes carry corresponding documentation updates. Task status and roadmap reflect the latest decisions. |

**Success.** The agent cites GitHub records for the selection, first step and proof of completion. If blocked, it identifies the decision needed and the next action once resolved.

## Who the workspace serves

All five groups are in scope. One person may belong to several.

| Audience | Goal | Example |
|---|---|---|
| Traders | Build a personal market screen | Follow a chart, open positions and a 15-minute countdown side by side. |
| Researchers | Compare market data | Compare prices on two venues over one interval and take notes. |
| Developers | Build reusable tools | Use a new source connector in multiple widgets. |
| AI-assisted builders | Create tools without programming | Describe a cumulative volume delta (CVD) widget and import the resulting file into a personal library. |
| Power users | Customize a workflow in detail | Link a watchlist to selected charts while leaving others independent. |

## First visit

**Decision.** Start with an empty canvas. Offer all three paths in **Add Widget**.

```text
Empty canvas → Add Widget
               ├── Widgets       → Choose a built-in tool
               ├── Workspaces    → Customize a preset
               └── Build with AI → Create with your agent and import
```

A visitor can add Perp Chart, Notes and a timer in any arrangement, adapt a workspace with its panels in place, or go straight to creating a widget or workspace with an agent. Built-ins and presets must work without an agent. The AI path must be available before adding a panel or choosing a template. Returning users with saved workspaces are a separate design case.

### Build with AI

1. Explore examples such as a countdown or linked wallet dashboard.
2. Copy the 0xViz MCP connection details from this section.
3. Follow the short instructions to add the connection to a preferred MCP-capable agent.
4. Adapt a sample prompt or describe the desired result in your own words.
5. Import the agent's widget or workspace file in the same section. Review permissions, then approve to start or cancel.

> Make a widget that shows the time left in each 15-minute round in large digits. Turn them red for the last 30 seconds.

**Success.** The user knows when to use 0xViz and when to switch to their agent. A user who already has a file can go directly to import.

## Creating through conversation

**Approved principle.** All customization should be accessible without writing code. People can use built-ins through the UI, describe new tools to their agent or write the code themselves.

| Participant | Responsibility |
|---|---|
| User | Connect the agent, describe the result, evaluate it and request changes in conversation. |
| Agent | Choose compatible MCP tools, handle implementation and produce an importable file. |
| 0xViz | Show the permissions the file needs and make approved tools available. |

### Discovering capabilities and limits

A user can ask “What can I build with this?” before choosing a design. MCP should expose tools, compatible inputs and outputs, supported combinations and constraints. The agent should explain them in the context of the user's goal.

> **User** — Can I enter one address and see positions and profit and loss together?
>
> **Example reply** — We can link Wallet to Position and PnL. You'll only enter the address once. Let's check which account data and history the source provides.

**Success.** The agent explains supported combinations, names limitations and offers alternatives where available. It makes no unsupported claims.

### Two messages, one timer

> I want big digits showing the time left in every 15-minute round.

> Make them a little bigger. Turn them red for the last 30 seconds.

The agent can ask about behavior. The user needs no tool names, API knowledge, programming language or file format. They import the file without editing it and see the requested timing and color change. An optional companion skill may help agents use the MCP tools. Whether to provide one remains open.

## Open Data Philosophy

These four approved principles apply to each feed, connector and widget.

| Principle | User benefit | Design question |
|---|---|---|
| Open Access | Reach the underlying data freely. | Where can users obtain the source records? |
| Transparency | Understand origin and processing. | Which values come directly from the source? How are others calculated? |
| Verifiability | Check results independently. | Can users reproduce the result and recognize gaps? |
| Permissionless Access | Inspect public data without an account or wallet connection. | Can users do this without signing in, signing a message or granting trading access? |

Someone pasting a public Hyperliquid address into Perp Chart should be able to compare a marker with public fills and inspect any grouping. They should be able to use the same data in a trade list or a custom analysis widget. Evaluate retention and redistribution conditions separately.

## Browser use without sign-in

Opening 0xViz, arranging a workspace and exploring public market data should require no 0xViz account, login or wallet connection.

1. Open Perp Chart and choose an instrument and price venue.
2. For position markers, select Hyperliquid or Lighter. Paste your own public address or another public address.
3. Inspect available entry and exit fills for the selected market and time window.
4. Track another address in a second chart. Changes in one stay local to that panel.

**Read-only tracking.** The address identifies the account. No connection, signature, private key or trading permission is needed. Price and account sources are separate choices. Fill markers, a complete open-position view and PnL analysis each require independent support.

**Privacy question.** How will users see which provider receives the address and under what conditions an imported widget can access it?

## Official support boundaries

0xViz focuses on reading, visualizing and researching markets. Users decide what to do with their widgets or forks.

| Intended first-party use | Outside official support |
|---|---|
| Display positions, fills and PnL | Route orders or open, modify or close positions |
| Track a public address read-only | Connect wallets, sign transactions or manage private keys and secret API keys |
| Read crypto and onchain market data | Connect directly to brokers or traditional markets |

Someone may build an order tool. That creates no commitment to offer a trading API or maintain their tool. Isolation and permission rules apply to every widget running inside 0xViz. An audit may check a position display without requiring a close-position action.

## Local-first storage and ownership

The user controls the workspace and personal data.

- No account or sign-in is required.
- Workspaces, the widget library and settings stay in the browser by default.
- Users can export all their personal data as a backup and restore it on another device.
- Operation should be independent of a central user database.
- Users can run the full project themselves. Document external sources needed for live feeds.

A custom widget, its links, settings and notes should survive a transfer to a self-hosted copy on another device without cloud sync. Optional sync remains open for later consideration. Personal synchronization and sharing a reusable layout serve different purposes.

## Markets and sources

**The trading venue defines scope.** Openness and verifiability guide feed priorities. Crypto and onchain venues may list contracts tracking oil, indices or other traditional assets.

| Example | In scope |
|---|---|
| Crypto pair on Binance | Yes |
| Contract tracking oil or a Nasdaq index on Hyperliquid | Yes |
| Direct feed from Nasdaq, a traditional commodity exchange or a forex venue | No |

**Design proposal.** Label the venue and contract so users can distinguish the traded price from an underlying index. Verify actual listings and release support separately.

### Connectors

Adding a market should reuse processing and visualization tools. Each connector should declare its instruments, market types and feeds. Offer only supported choices for the selected source.

| Source family | Initial examples | Use |
|---|---|---|
| Centralized crypto exchanges | Binance | Chart an instrument. |
| Onchain venues | Hyperliquid, Lighter | Show market data and public account fills. |
| Crypto prediction markets | Polymarket, Outcome | Track a round's price and remaining time. |

These are targets. Verify coverage per provider, instrument and account data type before making release claims.

## From an idea to a working widget

A user wants a CVD panel with configurable color and interval.

```text
Developer writes from docs and examples ─┐
                                         ├─ Compatible file → Browser import
User describes it to an agent with MCP ──┘                    ↓
                                                   Review permissions
                                                              ↓
                                                         Add Widget
```

**Success.** Both routes use identical import, permission and runtime rules. The panel works without editing the 0xViz source, rebuilding, waiting for a new release or maintaining an agent or MCP connection.

### Documentation for combining parts

Show each component's purpose, inputs, outputs, permissions and compatible neighbors. A developer should be able to start with an example and write only the unique part. For CVD, document the required trade fields, output timestamps and values, and how to pass that series to a chart. Reuse the exchange connection and renderer.

## Personal widget library

**Import once, reuse across workspaces.** Each panel is an independent instance of a shared definition.

| Action | Expected result |
|---|---|
| Import a widget file | The widget appears in the library and Add Widget. |
| Add it several times | Each instance has its own settings and layout. |
| Switch workspaces | Add an instance without uploading again. |
| Share a widget | Export a standalone file another user can import. |

Import CVD once, open two instances in one workspace and a third in another. Changing the first panel's appearance leaves both others intact.

## Widget communication

Widgets start independent. Users can link selected instances in one workspace. A link carries only the selected information.

| Link | Expected behavior |
|---|---|
| Watchlist → selected charts | Selecting ETH changes linked charts only. |
| Perp Chart → CVD | CVD follows the chart interval. |
| Wallet → PnL and Position | Both panels follow the selected account. |
| Calculation → visualization | A metric from one panel becomes an input to another. |

With two BTC charts, link the first to the watchlist. Selecting ETH changes the first and leaves the second on BTC. After unlinking, neither responds to later selections.

## Permissions and isolation

Before a widget runs, show what access it requests and why. Users can approve or cancel installation, inspect permissions later and revoke them individually.

### Example permission review for Hyperliquid Wallet Analytics

| Access | Requested | Scope |
|---|---|---|
| Market data | Yes | Read 0xViz market feeds. |
| Public wallet data | Yes | Inspect public fills for the chosen address. |
| Widget storage | Yes | Save this widget's display and calculation settings. |
| Personal notes | No | No access to note content. |
| Other widgets | No | No access to independent panels' data. |
| Direct network | No | No direct calls to outside services. |

Linking Wallet to PnL shares only the chosen address. Other settings and personal notes stay private. Revoking wallet access stops new data from that source while preserving separately granted storage access.

## Workspace portability and sharing

Export one workspace as a single file so another person can reuse its tools, layout and connections.

| Include | Exclude by default |
|---|---|
| Built-ins, custom widgets, charts and indicators used here | Other workspaces and unused library entries |
| Positions, dimensions, theme and nonpersonal settings | Note contents, personal addresses and private values |
| Definitions of links between panels | Personal data carried over the links |

In a shared Hyperliquid Whale Tracking layout, Wallet, PnL and Position open linked. The recipient enters their own address. The sender's address stays out of the file. A personal backup restores the owner's data. A shareable workspace lets someone reuse the arrangement with their own data. Community distribution of workspace templates remains an open design question.

## AI-native workspace creation

Users describe a task and layout. Their agent uses 0xViz MCP to select or build widgets, arrange them and connect them. It returns a single workspace file. The user decides whether to import it.

### Hyperliquid Whale Tracking

> Put a price chart on the left, open positions at the top right and PnL below them. Let me change the tracked Hyperliquid address in one place.

| Panel | Location | On address change |
|---|---|---|
| Perp Chart | Left | Keep price history and update the account markers. |
| Position | Upper right | Show the selected account's open positions. |
| PnL | Lower right | Plot the selected account's profit and loss. |

**Success.** The file contains the panels and connections. The agent needs no personal address. The user pastes an address into Wallet once. Values from the previous account never appear as the new account's data.

## Customization hierarchy

```text
0xViz
├── Workspace
│   ├── Canvas and layout
│   └── Themes and appearance
├── Widgets
│   ├── Built-ins
│   ├── User-created widgets
│   └── Chart extensions
│       ├── Indicators
│       ├── Drawing tools
│       ├── Overlays
│       └── Custom data layers
└── Data
    ├── Exchange connectors
    ├── Custom sources
    └── Processing
```

**Product priority.** First create and add widgets, then extend charts, then connect new data sources. Shared infrastructure may need to come earlier for technical reasons.

The same creation experience should support a CVD indicator, a stat card, a chart with many series and an account dashboard. A 15-minute countdown may use only the clock. Its value comes from letting someone see time remaining at the size they need. Market data is optional.

## The chart as an extensible widget

Users should be able to build any of these modular extensions by hand or through an agent. The table gives no priority order.

| Extension | Example |
|---|---|
| Indicator | CVD in a pane sharing the time axis |
| Drawing tool | A custom measurement method |
| Overlay | A reference curve over candles |
| Data layer | Events placed at source timestamps |

Calculation and presentation are independent choices. The same calculation might appear in a pane or overlay. A common file format for all four remains open.

## Design principles

| User freedom | What 0xViz should provide |
|---|---|
| Choose a source | Common structures and an easy route to new venues |
| Process data | Custom metrics and calculations |
| Choose a visualization | A customizable base chart and alternative displays |
| Design a workspace | Position, resize and combine panels |
| Build tools | Documented rules for hand-written and agent-generated widgets |

Modularity connects these goals. A timer should have no chart or exchange dependency. A visualization should reuse data infrastructure and focus on its calculation and presentation.

## Open product decisions

- If cloud sync is offered, which data can users choose to move?
- Should prediction markets outside crypto be in scope?
- Which connectors, assets and data types can we verify today? What limits must the announcement mention?
- How should we prioritize the four chart extension types? Can a CVD definition serve as both a widget and an indicator?
- Should a shared widget optionally include selected display settings?
- Are permissions granted per definition or per instance?
- How should we design the file format, isolated runtime and persistent library?

Move resolved decisions back into the relevant sections.
