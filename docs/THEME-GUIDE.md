# Theme Guide

How themes and the terminal shell work in 0xViz. Widget content rules: [WIDGET-GUIDE.md](./WIDGET-GUIDE.md).

Themes are **palettes** built on [shadcn/ui](https://ui.shadcn.com) CSS variables. A theme can also bring its own fonts. Layout, spacing, font sizes and component structure stay fixed across themes.

---

## Source files

| File | Role |
|------|------|
| `src/index.css` | shadcn theme token blocks per `[data-theme='…']` |
| `src/App.css` | `react-grid-layout` resize overrides only |
| `src/themeStorage.ts` | Theme IDs, labels, localStorage |
| `src/ThemeSelect.tsx` | Header theme dropdown |
| `components.json` | shadcn project config |
| `index.html` | Initial `data-theme` on `<html>` |

Theme is applied via `document.documentElement.dataset.theme`. For a dark palette `applyTheme` also adds the shadcn `.dark` class (driving every `dark:` variant) and sets the native `color-scheme` to `dark`. For a light one it removes `.dark` and sets `color-scheme: light`. Default: `neutral`. Unknown saved theme ids fall back to `neutral`.

---

## Built-in themes

| ID | Label | shadcn preset |
|----|-------|---------------|
| `neutral` | Neutral | `b1D0dv86` |
| `stone` | Stone | `bKZTOaNk` |
| `mauve` | Mauve | `b6ZjlcKFk` |
| `taupe` | Taupe | `blTaKtCok` |
| `olive` | Olive | `b6t6ENHec` |
| `black` | Black | Neutral-derived custom palette (`#000000` background) |
| `cream` | Cream | Warm light palette; workspace canvas, panel/card shell and chart canvas `#FDF6E3` (light) |

Ten more follow the look of publication charts. Each has its own candle and line colors:

| ID | Label | After | Appearance | Title font |
|----|-------|-------|------------|------------|
| `salmon` | Salmon | Financial Times | Light | Libre Baskerville |
| `terminal` | Terminal | Bloomberg terminal | Dark | IBM Plex Mono (all text, and the chart labels) |
| `crimson` | Crimson | The Economist | Light | Source Serif 4 |
| `slate` | Slate | NYT Upshot | Light | Gelasio |
| `ledger` | Ledger | Wall Street Journal | Light | Newsreader |
| `atlas` | Atlas | Our World in Data | Light | Playfair Display |
| `forecast` | Forecast | FiveThirtyEight | Light | Archivo |
| `vivid` | Vivid | Apple Health | Dark | Inter |
| `indigo` | Indigo | Stripe | Light | Inter |
| `print` | Print | Monocle | Light | Lora |

### Fonts

| Variable | Use |
|----------|-----|
| `--font-sans` | All text |
| `--font-title` | Panel and dialog titles and the headings in Notes, through the `font-heading` class; `--font-sans` without it |
| `--chart-font` | Labels on the chart canvas; the chart library's own font without it (`src/lib/chartFont.ts`) |

Font packages are imported in `src/index.css`. The browser loads a file only once a theme that uses it is shown. Use fonts with an open license.

### Light vs dark palettes

A theme is either dark or light, and `THEME_APPEARANCES` in `src/themeStorage.ts` records which. A light palette must define its own *dark* text, borders, muted text and focus ring, because on a light canvas the dark themes' low-alpha white hairlines and near-white market tokens disappear. It must also keep buy/sell/up/down distinguishable as readable colors, and provide chart tokens that stay legible as lines on light surfaces. `dark:` utility branches only apply to dark themes; a light theme gets shadcn's base (light) branch.

### Core variables

| Variable | Typical use |
|----------|-------------|
| `--background` / `--foreground` | Page and primary text |
| `--card` / `--card-foreground` | Panel surfaces |
| `--popover` | Dropdowns, menus |
| `--muted` / `--muted-foreground` | Secondary text; `--muted-foreground` is also the Perp Chart's axis and value-scale label gray, so it needs 4.5:1 on the chart background |
| `--border` / `--input` / `--ring` | Borders and focus |
| `--bid`, `--ask`, `--up`, `--down`, `--long`, `--short` | Market semantics |
| `--win` | The winning side of a market (BTC 15m Odds, BTC 15m Watchlist, 15min Binary Wide): `--up`, or green in the six neutral dark themes, where `--up` is gray |
| `--profit` / `--profit-foreground` | What is left of 100¢ in BTC 15m Cheapest Pair; the same gold and dark text in every theme |
| `--poster` / `--poster-ink` | Paper and ink of 15min Countdown, swapped in the last minute and every second of its last ten; the same orange and black in every theme |
| `--fill-up` / `--fill-down` / `--fill-foreground` | Filled boxes and bars of both sides and the text on them (BTC 15m Cheapest Pair, BTC 15m Up vs Down): `--win`, `--down` and `--card`; Forecast has brighter fills with dark text |
| `--chart-glow` | Chart placeholder gradient |
| `--chart-background` | Chart canvas/pane background (`transparent` by default so the card shows through; Cream and the publication themes paint the color of their panels) |

Full token blocks: `src/index.css`.

---

## Custom themes

**New theme** in the theme menu copies the current theme; the user names it and picks four colors (background, panels, text, accent). `src/customThemes.ts` derives the other tokens and `paint` in `src/themeStorage.ts` sets them inline over the `data-theme` block of the base theme. A palette with dark text on light panels is treated as light, and takes its market colors from Cream if the base is dark. The new theme also starts with the chart colors of the copied one.

---

## Add a new theme

### 1. Get preset colors

Create a preset at [ui.shadcn.com/create](https://ui.shadcn.com/create), then extract the `.dark` block:

```bash
npx shadcn@latest preset decode <code>
```

### 2. Add CSS block in `src/index.css`

```css
[data-theme='my-theme'] {
  --background: oklch(...);
  --foreground: oklch(...);
  /* copy full token set from an existing theme and adjust colors only */
}
```

Include market tokens (`--bid`, `--ask`, etc.) and `--chart-glow`.

### 3. Register in `src/themeStorage.ts`

```ts
export const THEMES = [
  // ...
  'my-theme',
] as const

export const THEME_LABELS: Record<Theme, string> = {
  // ...
  'my-theme': 'My Theme',
}

export const THEME_APPEARANCES: Record<Theme, ThemeAppearance> = {
  // every existing dark theme stays 'dark'
  'my-theme': 'light', // 'light' removes `.dark` and sets color-scheme: light
}
```

`ThemeSelect` picks up `THEMES` automatically.

### 4. Keep shell fixed

Do not change spacing, font sizes, radius, or layout per theme. Themes change color tokens and the font variables only.

The colors, opacities, line widths and line styles a user gives to candles, indicators and drawings, and the candle parts that are hidden, are remembered per theme (`src/lib/themeColors.ts`). A theme that was never edited shows the look from before the first edit.

Every light theme, and a dark one that wants to, has default chart colors of its own (`src/market/themeDefaultColors.ts`). A chart made in Black shows the Cream defaults in Cream, and one made in Cream shows the dark defaults in Black; colors the user picked are never translated unless they equal a default.

---

## Shell & grid (theme-independent)

| Topic | Value |
|-------|-------|
| Grid | `react-grid-layout` v2 |
| Breakpoints | lg 36 cols / md 24 / sm 12 |
| Row height | 11px |
| Overlap | Enabled — last dragged panel on top |
| Layout storage | `localStorage` key `0xdeck-workspace` (per workspace: the `lg` layout plus the narrower ones the user arranged) |
| Resize | 8 invisible handles (edges + corners) |
| Workspace scroll | Outer `main.workspace-scroller` (`App.tsx`) scrolls when panels extend below the viewport |
| Scrollbars | Hidden for `.workspace-scroller` and `.panel-body` (`App.css`); regions remain scrollable |
| Screen shortcuts | `m` then `1`–`9` jumps to workspace screens 1–9 (`screenNavigationShortcuts.ts`) |
| Screen Lock | Right-side bar toggle (`App.tsx`, in-memory) pins the workspace to the active screen; `m` + `1`–`9` still jumps, resize re-aligns |

---

## Design rules

1. **No hardcoded colors in widgets** — use shadcn/Tailwind semantic tokens (`text-up`, `text-bid`, `bg-card`, …)
2. **One shell for all widgets** — shadcn `Card` panel chrome in `App.tsx`
3. **Colors and fonts only** — no per-theme layout overrides
4. **Tabular nums** — trading data stays aligned
