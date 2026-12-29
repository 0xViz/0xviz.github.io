import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { positionMarkersNotice } from './positionMarkersNotice.ts'

describe('positionMarkersNotice', () => {
  it('says that a fully read range has no BTC fills, and nothing when it has some', () => {
    assert.equal(
      positionMarkersNotice({ status: 'complete' }, false),
      'Position Markers: no BTC fills in this range',
    )
    assert.equal(positionMarkersNotice({ status: 'complete' }, true), null)
  })

  it('claims nothing while the fills load', () => {
    assert.equal(positionMarkersNotice({ status: 'loading' }, false), null)
  })

  it('never calls a partly read range empty', () => {
    const load = { status: 'partial', loadedUntil: Date.UTC(2026, 11, 28, 17, 47) } as const
    assert.match(positionMarkersNotice(load, false) ?? '', /too many fills to check them all/)
    assert.match(positionMarkersNotice(load, true) ?? '', /can be missing after .*:47/)
    assert.match(
      positionMarkersNotice({ status: 'partial', loadedUntil: null }, true) ?? '',
      /can be missing, this wallet/,
    )
  })

  it('shows a failure as it is', () => {
    assert.equal(positionMarkersNotice({ status: 'message', message: 'Offline' }, false), 'Offline')
  })
})
