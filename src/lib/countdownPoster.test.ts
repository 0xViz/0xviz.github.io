import assert from 'node:assert/strict'
import test from 'node:test'
import { readCountdownFace } from './countdownPoster.ts'

const START = 1_800_000_000

test('a round counts from 15:00 and starts again at the next quarter', () => {
  assert.deepEqual(readCountdownFace(START), { text: '15:00', share: 1, isLastMinute: false })
  assert.equal(readCountdownFace(START + 450).share, 0.5)
  assert.equal(readCountdownFace(START + 301).text, '9:59')
  assert.equal(readCountdownFace(START + 899.9).text, '1')
  assert.equal(readCountdownFace(START + 900).text, '15:00')
})

test('the last minute shows only its seconds', () => {
  assert.deepEqual(
    [840, 841, 891].map((passed) => readCountdownFace(START + passed)).map((face) => [face.text, face.isLastMinute]),
    [['1:00', false], ['59', true], ['9', true]],
  )
})
