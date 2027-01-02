import assert from 'node:assert/strict'
import { it, mock } from 'node:test'
import {
  DirectStreamClient,
  STREAM_HEARTBEAT_MS,
  STREAM_SILENCE_MS,
} from './directStreamClient.ts'

class FakeSocket extends EventTarget {
  sent = 0
  send() {
    this.sent += 1
  }
  close() {}
  receive() {
    this.dispatchEvent(new MessageEvent('message', { data: 'pong' }))
  }
}

function connect() {
  const sockets: FakeSocket[] = []
  const client = new DirectStreamClient({
    channel: 'quiet',
    source: { url: 'wss://example.test', heartbeatMessage: 'ping', parse: () => null },
    createSocket: () => {
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket as unknown as WebSocket
    },
    onMessage: () => {},
  })
  client.connect()
  sockets[0].dispatchEvent(new Event('open'))
  return { client, sockets }
}

it('the reply to a heartbeat starts the next one, never the heartbeat itself', () => {
  mock.timers.enable({ apis: ['setTimeout'] })
  try {
    const { client, sockets } = connect()
    for (let beat = 1; beat <= 5; beat += 1) {
      mock.timers.tick(STREAM_HEARTBEAT_MS)
      assert.equal(sockets[0].sent, beat)
      sockets[0].receive()
      // More messages do not postpone or double it.
      sockets[0].receive()
    }
    assert.equal(sockets.length, 1)

    mock.timers.tick(STREAM_HEARTBEAT_MS)
    assert.equal(sockets[0].sent, 6)
    // No answer: no further heartbeat, and the connection is replaced.
    mock.timers.tick(STREAM_SILENCE_MS - STREAM_HEARTBEAT_MS)
    mock.timers.tick(1_000)
    assert.equal(sockets[0].sent, 6)
    assert.equal(sockets.length, 2)
    client.disconnect()
  } finally {
    mock.timers.reset()
  }
})
