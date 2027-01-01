# Widget standard

This is the contract for widgets built in the 0xViz source tree. Follow the [guide](WIDGET-GUIDE.md#add-a-new-widget) for the sequence and the [starter](../templates/widget/README.md) for the registration example. The [product vision](product/PRODUCT-VISION.md#from-an-idea-to-a-working-widget) describes future extension paths.

## WidgetDefinition

Register each type once in [WIDGET_REGISTRY](../src/widgets/registry/definitions.tsx). Match the [TypeScript contract](../src/widgets/registry/types.ts). The registry derives the type union and feeds the panel catalog.

| Field | Contract |
| --- | --- |
| `id` | Required stable, unique kebab-case template ID. Check prefix collisions before use. |
| `title` | Required display name for menus and accessible labels, even when the header hides it. |
| `description` | Required concise hint. Gallery search includes this text. |
| `component` | Required body accepting `WidgetInstanceProps` with `panelId` and `headerSettings`. An adapter may pass a subset to a reusable component. |
| `grid` | Supply initial `x`, `y`, `w`, `h` and usable `minW`, `minH`. Optional `maxW` and `maxH` constrain resizing. |
| `openSize` | Optional `w` and `h` for additions. Omission uses minimum dimensions. |
| `headerSettings` | Required. Set `interval` and `indicators` explicitly. Enable other fields only with working controls. |
| `stateScope` | Required. Choose `instance` for panel state or `workspace` for intentional sharing. The body implements that policy. |
| `data` | Required declaration of query and channel metadata. The panel or its hook performs the reads. |
| `category` | Optional gallery group, one of `charts`, `btc-15m` or `general`. Defaults to `general`. |
| `hideHeaderTitle` | Optional. Hides the static title in the header. |
| `headerSlot` | Optional. Provides a portal target for a panel’s own controls. |
| `bare` | Optional. Renders above panels without a card, header or resize edges. Excluded from the gallery. See [Widget Button](../src/WidgetButtonPanel.tsx). |

## Identity and instances

[createPanelInstance](../src/panels.ts) gives a new panel the template ID followed by a hyphen and a six-character suffix. Use the supplied `panelId` as an opaque key. The layout item’s `i` matches it. Older or initial records can use exact template IDs.

The [resolver](../src/widgets/registry/index.ts) checks for an exact match first, then takes the first registered prefix ending in a hyphen. Avoid overlapping IDs such as `notes` and `notes-extra`. A generated `notes-extra-abc123` can otherwise resolve to Notes. Renaming an existing ID requires a migration for layouts and related records.

## Layout

The [grid](../src/breakpoints.ts) has 36, 24 and 12 columns at large, medium and small widths. Initial coordinates are on the large grid. The Add widget menu searches down from the visible area. A gallery pick searches near its button. Allow room for content at minimum size and verify the narrow layout separately.

[App](../src/App.tsx) owns the standard card, header, drag handle, close control and resize edges. Render only the body. A bare control provides its own `.panel-drag-handle` and uses the shell’s move and remove actions. For a custom gallery drawing, use [WidgetPreview](../src/WidgetPreview.tsx) with theme colors and static content.

### Semantic colors

Use existing shadcn components and [theme tokens](THEME-GUIDE.md). Use `text-foreground` for values, `text-muted-foreground` for labels, `text-bid` and `text-ask` for sides of a book, `text-up` and `text-down` for direction, and `text-long` and `text-short` for positions. Use tabular figures for changing numbers. Avoid hardcoded widget colors.

## Header settings

Keep [field declarations](../src/widgetSettings/types.ts) consistent with the mounted registration and its handlers. The shell checks [widgetHasHeaderControls](../src/widgets/registry/index.ts) before mounting [PanelHeaderControls](../src/PanelHeaderControls.tsx). At least one of `interval`, `indicators` or `tools` must be enabled for this path. Setting only `exchange` or `chartMenu` cannot mount it.

| Field | Behavior |
| --- | --- |
| `exchange` | Market selector with a registered value and change handler. |
| `interval` | Use the shared candle labels or the widget’s registered interval options. |
| `indicators` | Supply supported choices, availability, actions and settings. |
| `tools` | Enable the drawing menu only with the corresponding handlers. |
| `chartMenu` | Enables chart settings and note for a non-candle chart. Perp Chart gets them through its exchange controls. |

Perp Chart uses [useMarketWidgetSettings](../src/hooks/useMarketWidgetSettings.ts). For custom options see [binary indicators](../src/hooks/useBinaryWideIndicators.ts) and [useWidgetSettingsRegistration](../src/hooks/useWidgetSettingsRegistration.ts). Chart tools, indicators and interactions follow the [chart object standard](CHART-OBJECT-STANDARD.md).

For custom header content, set `headerSlot`, resolve [panelHeaderSlotId](../src/lib/panelHeaderSlot.ts) with the current panel ID and wrap interactive elements in `.panel-controls` so they do not start a drag. [Stat Card](../src/StatCardPanel.tsx) demonstrates a standalone exchange picker.

## Data modes

| `kind` | Required metadata |
| --- | --- |
| `none` | No static queries or channels declared. |
| `rest` | `queries`, a readonly list of supported query sources. |
| `stream` | A single `channel` string. |
| `query-and-stream` | `queries` plus either `channel` or a readonly `channels` list. |

The current [query type](../src/widgets/data/types.ts) accepts `candles`. Declare supported sources accurately. Document any dynamic source in the guide. For example, BTC 15m Odds declares `none` while its [hook](../src/hooks/useBtc15mOdds.ts) selects a changing round. Inspect the hook and transport before claiming that a widget works offline.

- Use existing clients and [share identical requests](../src/lib/requestCache.ts) by all inputs that affect the response. Route Binance futures requests through [requestBinanceRows](../src/market/binanceRequest.ts) with the correct endpoint weight.
- Use [subscribeWidgetStream](../src/widgets/stream/sharedClient.ts) for shared channels. Release the subscription on source change or unmount. Guard against late responses. Another subscriber must keep receiving events until it unsubscribes.
- Document provider, instrument, units, time basis, coverage and fallback behavior where relevant. Keep the [direct and relay paths](WIDGET-GUIDE.md#websocket-stream-foundation) explicit.

## Data states

For loading and errors use [WidgetDataStateView](../src/widgets/components/WidgetDataStateView.tsx) with `WidgetDataNotReadyState`. A custom skeleton can use `loadingFallback`. Supply an error message. Pass `onRetry` only when automatic retries also occur. Use `retrying` while a requested retry is pending.

Render ready content in the body. Distinguish missing values from zero and stale readings from live ones. Never substitute mock prices for unavailable data. Local widgets with no data requests need no network state view.

## Persistence

- For panel settings, use [the panel store](../src/lib/panelSettingStore.ts) with a sanitizer and stable defaults. Preserve the `{ [panelId]: record }` shape under `0xdeck-widget-*` for [chart cloning](../src/lib/clonePanel.ts). See [Stat Card settings](../src/statCardSettings.ts).
- For workspace values, pass the ID from [useWorkspaceScope](../src/context/workspaceScopeContextValue.ts) explicitly to scoped reads and writes. Another tab can change the active ID in storage. Never choose the mounted widget’s write target by rereading that global value.
- Use `writeStorage` or `writeStorageOrThrow` from [browser storage](../src/lib/browserStorage.ts) for local storage writes. Preserve the `0xdeck-` prefix for [backup](../src/lib/appBackup.ts) coverage. Document key ownership, defaults and migration behavior in the [storage inventory](../AGENTS.md#persistence-keys-localstorage).

## Definition of done

Apply the relevant checks to the implementation revision. Record the action, expected result, observed result and any missing evidence. See [verification](../CONTRIBUTING.md#verification) for commands and permissions.

- [ ] One stable definition, compatible body and correct picker placement. No duplicated shell controls.
- [ ] Two instances have distinct IDs. Moving or closing one leaves the other usable. Reload preserves the intended settings and layout.
- [ ] Check minimum size, narrow layout, keyboard access and light and dark themes. Verify each exposed control changes the intended instance.
- [ ] For shared state, verify the intended sharing boundary in two workspaces and two tabs. Check backup and restore using disposable data if persistence changes.
- [ ] For live data, check loading, failure, recovery, source changes, late results and last-subscriber cleanup. Compare metadata with actual data paths.
- [ ] Record `npm run build`, `npm run lint` and the applicable unit and browser checks. Report checks skipped or blocked.
- [ ] Update usage, widget examples, storage and technical references affected by the change. Include [handoff evidence](../AGENTS.md#handoff) for outstanding work.
