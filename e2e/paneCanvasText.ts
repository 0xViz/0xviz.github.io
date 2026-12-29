import type { Page } from '@playwright/test'

/**
 * Canvas status-dot capture for the chart app specs.
 *
 * A pane's status dot is painted on a canvas, so a DOM assertion cannot see it.
 * This hooks `arc` *before* the app boots and records every distinct dot as
 * `<fillStyle> y=<centre>`, plus every painted string, which proves that no
 * status text reaches the chart. Entries stay unique and capped.
 */
export type PaneCanvasText = {
  /** Every distinct string and dot painted since the last document load. */
  texts: () => Promise<string[]>
}

type CanvasTextWindow = { __paneCanvasTexts?: string[] }

export async function capturePaneCanvasText(page: Page): Promise<PaneCanvasText> {
  await page.addInitScript(() => {
    const recorded: string[] = []
    ;(window as unknown as CanvasTextWindow).__paneCanvasTexts = recorded
    const original = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (
      this: CanvasRenderingContext2D,
      text: string,
      x: number,
      y: number,
      maxWidth?: number,
    ) {
      const value = String(text)
      if (!recorded.includes(value) && recorded.length < 200) recorded.push(value)
      return maxWidth === undefined
        ? original.call(this, text, x, y)
        : original.call(this, text, x, y, maxWidth)
    }
    // The stale mark is a cross: two red lines from `centre - 3`.
    const originalMoveTo = CanvasRenderingContext2D.prototype.moveTo
    CanvasRenderingContext2D.prototype.moveTo = function (this: CanvasRenderingContext2D, x, y) {
      if (this.strokeStyle === 'rgba(239, 68, 68, 0.9)') {
        const value = `cross ${this.strokeStyle} y=${y + 3}`
        if (!recorded.includes(value) && recorded.length < 200) recorded.push(value)
      }
      return originalMoveTo.call(this, x, y)
    }
    const originalArc = CanvasRenderingContext2D.prototype.arc
    CanvasRenderingContext2D.prototype.arc = function (this: CanvasRenderingContext2D, ...args) {
      const value = `${String(this.fillStyle)} y=${args[1]}`
      if (!recorded.includes(value) && recorded.length < 200) recorded.push(value)
      return originalArc.apply(this, args)
    }
  })
  return {
    texts: () =>
      page.evaluate(
        () => [...((window as unknown as CanvasTextWindow).__paneCanvasTexts ?? [])],
      ),
  }
}

/** Entry of a live (green dot) or stale (red cross) feed on the given stacked row. */
export function statusDot(tone: 'live' | 'stale', row = 0): RegExp {
  const color = tone === 'live' ? '34, 197, 94' : '239, 68, 68'
  const shape = tone === 'live' ? '' : 'cross '
  return new RegExp(`^${shape}rgba\\(${color}, 0\\.9\\) y=${9 + row * 12}$`)
}

/** The status wording the charts used to paint. */
export const PANE_STATUS_TEXT = /^(LEV LIQ|SL|TP|AGG LIQ|LIQ|LIQ EVT|EVT) · /

/** True when one painted string matches `pattern`. */
export async function panePaints(
  capture: PaneCanvasText,
  pattern: RegExp,
): Promise<boolean> {
  return (await capture.texts()).some((text) => pattern.test(text))
}
