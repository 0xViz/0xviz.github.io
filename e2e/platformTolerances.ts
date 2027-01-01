/**
 * Platform-calibrated expectations for canvas pixel assertions (#335).
 *
 * The e2e pixel expectations were first measured on a Linux host where
 * Chromium's text rasteriser made the label core the modal exact RGBA of every
 * axis cell. macOS Chromium rasterises the same glyphs with a different
 * coverage distribution: there the modal exact pixel is a faint antialias edge
 * (neutral price axis `rgba(0,0,0,1)` with 100 px, cream price axis
 * `rgb(235,227,209)` with 16 px), not the text core.
 *
 * A GitHub-hosted Ubuntu runner (Chromium from Playwright 1.64.1, DejaVu Sans
 * for the chart's `10px sans-serif`, device pixel ratio 1) shows the same
 * effect on Linux, but only on the short indicator-pane axes. The time axis and
 * the candle pane still have the core as their modal pixel (neutral
 * `rgba(161,161,161,255)` with 278 px and 60 px). The RSI pane has few label
 * glyphs: its exact core has 6 px while the edge shade `rgba(160,160,160,220)`
 * has 8 px (neutral), and on cream the edge `rgb(125,110,97)` has 15 px against
 * 6 px of the core `rgb(103,87,75)`. So the modal pick measured alpha 220 and a
 * 22-level colour gap although the label is painted opaque in the right token.
 *
 * Every platform therefore selects the highest-coverage pixel, which is the
 * text core wherever the glyphs are painted. Expected colours, tolerances and
 * the opaque-alpha floor stay as measured. On the same runner this sampling
 * still fails the spec for a low-contrast label token (neutral measured
 * `rgb(58,58,58)`, cream `rgb(220,202,188)`) and for labels painted at 50 %
 * alpha again (neutral core alpha 128, cream `rgb(178,166,151)`).
 *
 * Keep this the single platform-aware place for e2e pixel expectations. A new
 * platform difference belongs here with its measured values; do not lower a
 * tolerance to make another platform pass.
 */
export const IS_DARWIN = process.platform === 'darwin'

export type LabelInkSampling = 'modal-exact-rgba' | 'highest-coverage'

/**
 * How an axis cell's label ink is picked from its non-background pixels:
 * - `highest-coverage` (all platforms): the pixel whose text coverage is
 *   highest — maximum alpha on a transparent chart canvas (neutral), minimum
 *   luminance on an opaque one (cream) — with pixel count breaking ties.
 * - `modal-exact-rgba`: the most frequent exact RGBA, the pre-#335 rule. It is
 *   kept for comparison only; it picks an antialias edge on short axes.
 */
export const LABEL_INK_SAMPLING: LabelInkSampling = 'highest-coverage'
