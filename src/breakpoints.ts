/** Width the right-side screen bar takes from the grid (24px buttons + 16px right padding). */
const SCREEN_BAR_WIDTH = 40

/** Grid widths; windows of 1200px and 768px still start the lg and md layouts. */
export const BREAKPOINTS = {
  lg: 1200 - SCREEN_BAR_WIDTH,
  md: 768 - SCREEN_BAR_WIDTH,
  sm: 0,
} as const

export const COLS = {
  lg: 36,
  md: 24,
  sm: 12,
} as const

/** 32px @ 12 cols → ~11px @ 36 cols (finer vertical snap, same visual height). */
export const ROW_HEIGHT = 11

export type BreakpointKey = keyof typeof BREAKPOINTS

export const BREAKPOINT_KEYS: BreakpointKey[] = ['lg', 'md', 'sm']

export type NarrowBreakpoint = Exclude<BreakpointKey, 'lg'>

/** Same bounds as react-grid-layout, which starts a breakpoint one pixel above its width. */
export function breakpointFromWidth(width: number): BreakpointKey {
  if (width > BREAKPOINTS.lg) return 'lg'
  if (width > BREAKPOINTS.md) return 'md'
  return 'sm'
}
