/**
 * Browser → exchange WebSocket with the reconnect rules every direct feed needs.
 *
 * Emits the same `event` messages as the backend relay. Unlike the relay it is
 * the only link to the exchange, so it also:
 *
 * - keeps retrying (capped backoff) instead of giving up;
 * - replaces a connection that went silent (sleep, network change), because a
 *   half-open socket never fires `close`;
 * - delivers what was missed while disconnected before live messages resume,
 *   for sources that can fetch it.
 */
import type { SharedStreamClient, SharedStreamHandlers } from '../lib/streamSubscriptionRegistry.ts'
import type { WidgetStreamConnectionState } from '../widgets/stream/client.ts'
import type { ServerMessage } from '../widgets/stream/messages.ts'

const BASE_RECONNECT_DELAY_MS = 1_000
const MAX_RECONNECT_DELAY_MS = 30_000
/** Longer than any healthy gap: BTC candles tick about every second. */
export const STREAM_SILENCE_MS = 30_000
/** Must stay well below the silence limit, which the reply has to beat. */
export const STREAM_HEARTBEAT_MS = 15_000

export type DirectStreamHandlers = SharedStreamHandlers<ServerMessage, WidgetStreamConnectionState>

export type DirectStreamSource<Payload> = {
  url: string
  /** Sent once per connection, for exchanges that subscribe by message; a list is sent in order. */
  subscribeMessage?: string | readonly string[]
  /**
   * Sent periodically on feeds that can be quiet for long stretches. With a
   * heartbeat any inbound message proves the link is alive; without one only a
   * parsed payload does.
   */
  heartbeatMessage?: string
  /** For exchanges that ask for more frequent heartbeats than the usual one. */
  heartbeatMs?: number
  parse: (data: unknown) => Payload | null
  resume?: {
    /** Where to resume when nothing was delivered yet. */
    initialMs: () => number
    positionMs: (payload: Payload) => number
    fetchMissed: (fromMs: number, signal: AbortSignal) => Promise<Payload[]>
  }
}

export type DirectStreamClientOptions<Payload> = DirectStreamHandlers & {
  channel: string
  source: DirectStreamSource<Payload>
  createSocket?: (url: string) => WebSocket
}

export class DirectStreamClient<Payload>
  implements SharedStreamClient<WidgetStreamConnectionState>
{
  private readonly options: DirectStreamClientOptions<Payload>
  private state: WidgetStreamConnectionState = 'idle'
  private socket: WebSocket | null = null
  private backfillAbort: AbortController | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private silenceTimer: ReturnType<typeof setTimeout> | null = null
  private heartbeatTimer: ReturnType<typeof setTimeout> | null = null
  private failedAttempts = 0
  /** Position of the newest payload delivered; a reconnect resumes here. */
  private resumeFromMs = 0

  constructor(options: DirectStreamClientOptions<Payload>) {
    this.options = options
  }

  getConnectionState(): WidgetStreamConnectionState {
    return this.state
  }

  connect(): void {
    if (this.socket || this.reconnectTimer) return
    this.resumeFromMs = this.options.source.resume?.initialMs() ?? 0
    this.failedAttempts = 0
    this.openSocket(false)
  }

  disconnect(): void {
    this.dropSocket()
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.reconnectTimer = null
    this.setState('closed')
  }

  private openSocket(isReconnect: boolean): void {
    this.setState(isReconnect ? 'reconnecting' : 'connecting')
    const { source, createSocket = (url: string) => new WebSocket(url) } = this.options
    const { resume, heartbeatMessage, subscribeMessage } = source
    const socket = createSocket(source.url)
    this.socket = socket
    /** Live payloads wait here until the missed ones have been delivered. */
    let held: Payload[] | null = isReconnect && resume ? [] : null
    this.armSilenceTimer(socket)

    socket.addEventListener('open', () => {
      if (this.socket !== socket) return
      for (const message of [subscribeMessage ?? []].flat()) socket.send(message)
      if (heartbeatMessage) this.armHeartbeat(socket, heartbeatMessage)
      if (!held || !resume) {
        this.markOpen()
        return
      }
      const abort = new AbortController()
      this.backfillAbort = abort
      resume.fetchMissed(this.resumeFromMs, abort.signal).then(
        (missed) => {
          if (this.socket !== socket) return
          const live = held ?? []
          held = null
          for (const payload of [...missed, ...live]) this.emit(payload)
          this.markOpen()
        },
        (error: unknown) => {
          if (this.socket !== socket) return
          this.options.onError?.(error instanceof Error ? error : new Error(String(error)))
          this.scheduleReconnect()
        },
      )
    })

    socket.addEventListener('message', (event) => {
      if (this.socket !== socket) return
      const payload = source.parse(event.data)
      if (payload !== null || heartbeatMessage) this.armSilenceTimer(socket)
      if (heartbeatMessage && !this.heartbeatTimer) this.armHeartbeat(socket, heartbeatMessage)
      if (payload === null) return
      if (held) held.push(payload)
      else this.emit(payload)
    })

    // A failed socket always fires `close` after `error`, so only `close` retries.
    socket.addEventListener('close', () => {
      if (this.socket === socket) this.scheduleReconnect()
    })
  }

  private emit(payload: Payload): void {
    const { resume } = this.options.source
    if (resume) this.resumeFromMs = Math.max(this.resumeFromMs, resume.positionMs(payload))
    this.options.onMessage({
      type: 'event',
      channel: this.options.channel,
      timestamp: new Date().toISOString(),
      payload,
    })
  }

  private markOpen(): void {
    this.failedAttempts = 0
    this.setState('open')
  }

  private armSilenceTimer(socket: WebSocket): void {
    if (this.silenceTimer) clearTimeout(this.silenceTimer)
    this.silenceTimer = setTimeout(() => {
      if (this.socket === socket) this.scheduleReconnect()
    }, STREAM_SILENCE_MS)
  }

  /**
   * The next one is armed by what the exchange sends after it, not by this timer: in a hidden tab
   * the browser delays timers that start each other by up to a minute, and the silence limit would
   * drop a healthy connection.
   */
  private armHeartbeat(socket: WebSocket, message: string): void {
    this.heartbeatTimer = setTimeout(() => {
      this.heartbeatTimer = null
      if (this.socket !== socket) return
      socket.send(message)
    }, this.options.source.heartbeatMs ?? STREAM_HEARTBEAT_MS)
  }

  private scheduleReconnect(): void {
    this.dropSocket()
    this.setState('reconnecting')
    const delay = Math.min(
      BASE_RECONNECT_DELAY_MS * 2 ** this.failedAttempts,
      MAX_RECONNECT_DELAY_MS,
    )
    this.failedAttempts += 1
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      this.openSocket(true)
    }, delay)
  }

  private dropSocket(): void {
    const socket = this.socket
    this.socket = null
    if (this.silenceTimer) clearTimeout(this.silenceTimer)
    this.silenceTimer = null
    if (this.heartbeatTimer) clearTimeout(this.heartbeatTimer)
    this.heartbeatTimer = null
    this.backfillAbort?.abort()
    this.backfillAbort = null
    socket?.close()
  }

  private setState(state: WidgetStreamConnectionState): void {
    this.state = state
    this.options.onStateChange?.(state)
  }
}
