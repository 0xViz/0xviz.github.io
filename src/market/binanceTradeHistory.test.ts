import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchTradesSince } from './binanceTradeHistory.ts'

const LAST_ID = 50_000

/** One trade per `1 / perSecond` seconds; the newest one is at second 10 000. */
function market(perSecond: number) {
  const requested: (string | null)[] = []
  const fetchImpl = (async (url: string) => {
    const fromId = new URL(url).searchParams.get('fromId')
    requested.push(fromId)
    const first = fromId === null ? LAST_ID - 999 : Number(fromId)
    return Response.json(
      Array.from({ length: 1000 }, (_, index) => ({
        a: first + index,
        p: String(first + index),
        T: (10_000 - (LAST_ID - first - index) / perSecond) * 1000,
      })),
    )
  }) as typeof fetch
  return { requested, fetchImpl }
}

test('reads back to the asked time without holes or repeated trades', async () => {
  const { requested, fetchImpl } = market(10)
  const ids: number[] = []
  await fetchTradesSince(9_100, (trades) => ids.push(...trades.map(({ price }) => price)), { fetchImpl })
  ids.sort((a, b) => a - b)
  assert.equal(ids.length, 9001)
  assert.equal(new Set(ids).size, ids.length)
  assert.equal(ids[0], LAST_ID - 9000)
  assert.equal(requested.length, 10)
})

test('a short gap needs one request', async () => {
  const { requested, fetchImpl } = market(10)
  await fetchTradesSince(9_990, () => {}, { fetchImpl })
  assert.deepEqual(requested, [null])
})

test('a rush reads 20 pages at once and the rest slowly, without holes', async () => {
  const { requested, fetchImpl } = market(30)
  const requestedAtPause: number[] = []
  const pause = async () => void requestedAtPause.push(requested.length)
  let count = 0
  await fetchTradesSince(9_100, (trades) => (count += trades.length), { fetchImpl, pause })
  assert.equal(count, 900 * 30 + 1)
  assert.deepEqual(requestedAtPause, [20, 21, 22, 23, 24, 25, 26, 27])
})

test('an extreme rush stops at the request budget', async () => {
  const { requested, fetchImpl } = market(1000)
  await fetchTradesSince(9_100, () => {}, { fetchImpl, pause: async () => {} })
  assert.ok(requested.length <= 80)
})

test('an interrupted reading goes on where it stopped, without holes or repeated trades', async () => {
  const { fetchImpl } = market(30)
  const ids: number[] = []
  const collect = (trades: { price: number }[]) => ids.push(...trades.map(({ price }) => price))
  const stop = new AbortController()
  let reached = { id: 0, time: 0 }
  await assert.rejects(
    fetchTradesSince(9_100, collect, {
      fetchImpl,
      signal: stop.signal,
      onReached: (oldest) => (reached = oldest),
      pause: async () => {
        stop.abort()
        throw stop.signal.reason
      },
    }),
  )
  assert.equal(reached.id, LAST_ID - 20 * 1000 + 1)
  await fetchTradesSince(9_100, collect, { fetchImpl, beforeId: reached.id, pause: async () => {} })
  assert.equal(ids.length, 900 * 30 + 1)
  assert.equal(new Set(ids).size, ids.length)
})
