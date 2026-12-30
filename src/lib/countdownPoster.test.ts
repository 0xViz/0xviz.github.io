import assert from 'node:assert/strict'
import test from 'node:test'
import { readCountdownFace } from './countdownPoster.ts'

const START = 1_800_000_000

test('a round counts from 15:00 and starts again at the next quarter', () => {
  assert.deepEqual(readCountdownFace(START), { text: '15:00', share: 1, isInverted: false, isFinal: false })
  assert.equal(readCountdownFace(START + 450).share, 0.5)
  assert.equal(readCountdownFace(START + 301).text, '9:59')
  assert.equal(readCountdownFace(START + 899.9).text, '1')
  assert.equal(readCountdownFace(START + 900).text, '15:00')
})

test('the last minute shows only its seconds, and its last ten swap the colors every second', () => {
  assert.deepEqual(
    [840, 841, 889, 890, 891, 899].map((passed) => readCountdownFace(START + passed)).map((face) => [face.text, face.isInverted, face.isFinal]),
    [
      ['1:00', false, false],
      ['59', true, false],
      ['11', true, false],
      ['10', false, true],
      ['9', true, true],
      ['1', true, true],
    ],
  )
})
