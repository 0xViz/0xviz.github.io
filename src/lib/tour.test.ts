import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isTourStepDone,
  nextTourStep,
  placeTourCard,
  shouldOfferTour,
  tourSteps,
  type TourView,
} from './tour.ts'

const storage = (values: Record<string, string>) => ({
  getItem: (key: string) => values[key] ?? null,
})

const view: TourView = {
  workspaceId: 'ws-1',
  workspaceIds: ['ws-1', 'ws-example-vwap'],
  breakpoint: 'lg',
  places: { chart: { x: 0, y: 0, w: 10, h: 10 } },
  settings: { chart: 'binance 1m' },
}

test('only a browser without an earlier visit is offered the tour', () => {
  assert.equal(shouldOfferTour(storage({})), true)
  assert.equal(shouldOfferTour(storage({ '0xdeck-theme': 'neutral' })), false)
  assert.equal(shouldOfferTour(storage({ '0xdeck-workspace': '{}' })), false)
})

test('an unfinished tour is offered again, a closed one is not', () => {
  assert.equal(shouldOfferTour(storage({ '0xdeck-tour': 'open', '0xdeck-theme': 'neutral' })), true)
  assert.equal(shouldOfferTour(storage({ '0xdeck-tour': 'closed' })), false)
})

test('blocked storage offers no tour', () => {
  const blocked = {
    getItem: () => {
      throw new Error('blocked')
    },
  }
  assert.equal(shouldOfferTour(blocked), false)
})

test('the steps follow each other and stop at the end', () => {
  const steps = tourSteps(view)
  assert.deepEqual(steps, ['example', 'chart', 'add', 'move'])
  assert.equal(nextTourStep('invite', steps), 'example')
  assert.equal(nextTourStep('move', steps), 'done')
  assert.equal(nextTourStep('done', steps), 'done')
})

test('without the example, or inside it, the tour starts at the chart', () => {
  assert.deepEqual(tourSteps({ ...view, workspaceIds: ['ws-1'] }), ['chart', 'add', 'move'])
  assert.deepEqual(tourSteps({ ...view, workspaceId: 'ws-example-vwap' }), ['chart', 'add', 'move'])
})

test('a new panel ends the add step, a closed one does not', () => {
  const added = { ...view, places: { ...view.places, notes: { x: 10, y: 0, w: 5, h: 5 } } }
  assert.equal(isTourStepDone('add', view, added), true)
  assert.equal(isTourStepDone('add', added, view), false)
  assert.equal(isTourStepDone('move', view, added), false)
})

test('a moved or resized panel ends the move step', () => {
  const at = (place: Partial<TourView['places'][string]>) => ({
    ...view,
    places: { chart: { ...view.places.chart, ...place } },
  })
  assert.equal(isTourStepDone('move', view, at({ x: 3 })), true)
  assert.equal(isTourStepDone('move', view, at({ h: 12 })), true)
  assert.equal(isTourStepDone('move', view, at({})), false)
  assert.equal(isTourStepDone('move', view, { ...at({ x: 3 }), breakpoint: 'md' }), false)
})

test('a changed chart ends the chart step, one that only appears does not', () => {
  assert.equal(
    isTourStepDone('chart', view, { ...view, settings: { chart: 'binance 15m' } }),
    true,
  )
  assert.equal(isTourStepDone('chart', { ...view, settings: {} }, view), false)
})

test('only opening the example ends the first step, and it ends no other', () => {
  const other = {
    ...view,
    workspaceId: 'ws-2',
    places: { notes: { x: 0, y: 0, w: 5, h: 5 } },
    settings: { chart: 'binance 1h' },
  }
  for (const step of ['example', 'chart', 'add', 'move'] as const) {
    assert.equal(isTourStepDone(step, view, other), false)
  }
  const example = { ...other, workspaceId: 'ws-example-vwap' }
  assert.equal(isTourStepDone('example', view, example), true)
  for (const step of ['chart', 'add', 'move'] as const) {
    assert.equal(isTourStepDone(step, view, example), false)
  }
})

test('the card stays inside the window next to its target', () => {
  const card = { width: 288, height: 120 }
  const viewport = { width: 1000, height: 700 }
  assert.deepEqual(placeTourCard(null, card, viewport), { left: 16, top: 564 })
  assert.deepEqual(
    placeTourCard({ left: 960, top: 16, width: 28, height: 28 }, card, viewport),
    { left: 696, top: 56 },
  )
  assert.deepEqual(
    placeTourCard({ left: 100, top: 600, width: 200, height: 30 }, card, viewport),
    { left: 100, top: 468 },
  )
})

test('beside a panel the card covers it only where neither side has room', () => {
  const card = { width: 288, height: 120 }
  const viewport = { width: 1000, height: 700 }
  const at = (left: number, width: number) =>
    placeTourCard({ left, top: 300, width, height: 30 }, card, viewport, 'beside')
  assert.deepEqual(at(16, 100), { left: 128, top: 300 })
  assert.deepEqual(at(800, 180), { left: 500, top: 300 })
  assert.deepEqual(at(16, 960), { left: 16, top: 342 })
})
