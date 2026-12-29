import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { hitTestPaneStatusDot, paintPaneStatusDot, type PaneStatusTone } from './paneStatusLabel.ts'

function paintedShape(tone: PaneStatusTone): string {
  const calls: string[] = []
  const record = (name: string) => () => void calls.push(name)
  const context = {
    beginPath: () => {},
    arc: record('arc'),
    moveTo: () => {},
    lineTo: record('line'),
    fill: record('fill'),
    stroke: record('stroke'),
  } as unknown as CanvasRenderingContext2D
  paintPaneStatusDot({
    context,
    horizontalPixelRatio: 1,
    verticalPixelRatio: 1,
    bitmapWidth: 100,
    tone,
  })
  return calls.join(' ')
}

describe('pane status mark', () => {
  it('has a different shape for every status', () => {
    assert.equal(paintedShape('live'), 'arc fill')
    assert.equal(paintedShape('pending'), 'arc stroke')
    assert.equal(paintedShape('stale'), 'line line stroke')
  })

  it('is hit on its own row only, and only where a mark is', () => {
    const hit = (x: number, y: number, rows = [0, 1, 2]) =>
      hitTestPaneStatusDot({ x, y, plotWidth: 100, rows })
    assert.equal(hit(92, 9), 0)
    assert.equal(hit(92, 21), 1)
    assert.equal(hit(99, 35), 2)
    assert.equal(hit(92, 9, [2]), null)
    assert.equal(hit(80, 9), null)
    assert.equal(hit(92, 60), null)
  })
})
