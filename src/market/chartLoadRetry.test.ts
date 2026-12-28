import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { chartLoadRetryDelayMs, isMarketRefusal } from './chartLoadRetry.ts'
import { requestMarketRows } from './directMarketRequest.ts'

async function failure(fetchImpl: typeof fetch): Promise<unknown> {
  return requestMarketRows('Binance', 'https://example.test', {}, { fetchImpl }).then(
    () => assert.fail('expected a failure'),
    (error: unknown) => error,
  )
}

describe('chart load retry', () => {
  it('asks every 5 s for the first minute, then every 30 s', () => {
    assert.equal(chartLoadRetryDelayMs(0, false), 5_000)
    assert.equal(chartLoadRetryDelayMs(11, false), 5_000)
    assert.equal(chartLoadRetryDelayMs(12, false), 30_000)
  })

  it('waits a minute when the exchange refuses to answer', async () => {
    for (const status of [403, 418, 429, 451]) {
      const error = await failure(async () => new Response('', { status }))
      assert.equal(isMarketRefusal(error), true, String(status))
    }
    assert.equal(chartLoadRetryDelayMs(0, true), 60_000)
  })

  it('treats an outage and a server error as temporary', async () => {
    const offline = await failure(async () => {
      throw new TypeError('Failed to fetch')
    })
    assert.equal(isMarketRefusal(offline), false)
    assert.equal(
      isMarketRefusal(await failure(async () => new Response('', { status: 503 }))),
      false,
    )
  })
})
