import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseBinanceForceOrder } from './liquidationsDirect.ts'

describe('parseBinanceForceOrder', () => {
  const order = { s: 'BTCUSDT', S: 'SELL', ap: '49921.20', z: '0.003', T: 1798373015058 }
  const frame = (o: object, e = 'forceOrder') => JSON.stringify({ e, E: 1798373016063, o })

  it('builds the same event and id as the recorder', () => {
    const parsed = parseBinanceForceOrder(frame(order))
    assert.equal(parsed?.id, 'binance|BTCUSDT|SELL|1798373016063|1798373015058|0.003|49921.20')
    assert.equal(parsed?.side, 'long')
    assert.equal(parsed?.tradeTime, 1798373015058)
    assert.ok(Math.abs((parsed?.notional ?? 0) - 149.7636) < 1e-9)
    assert.equal(parseBinanceForceOrder(frame({ ...order, S: 'BUY' }))?.side, 'short')
  })

  it('ignores heartbeat replies, other symbols and malformed frames', () => {
    for (const data of [
      '{"result":["btcusdt@forceOrder"],"id":1}', 'null', '{', frame(order, 'kline'),
      frame({ ...order, s: 'ETHUSDT' }), frame({ ...order, S: 'X' }), frame({ ...order, z: '0' }),
    ]) assert.equal(parseBinanceForceOrder(data), null)
  })
})
