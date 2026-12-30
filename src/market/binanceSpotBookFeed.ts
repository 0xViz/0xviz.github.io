/** Rows of Binance's BTCUSDT spot order book, one feed shared by all 15min Binary Zoom widgets. */
import {
  applySpotBookChange,
  BINANCE_SPOT_BOOK_CHANNEL,
  fetchSpotBookSnapshot,
  openSpotBook,
  riseRows,
  spotBookMiddle,
  spotBookRows,
  type BookRows,
  type SpotBook,
  type SpotBookChange,
} from '@/market/binanceSpotBook'
import { subscribeWidgetStream } from '@/widgets/stream/sharedClient'

const RETRY_MS = 5_000
const MAX_RETRY_MS = 60_000
/** After a longer break nothing is known about what is new. */
const MAX_BREAK_SECONDS = 30
/** A new whole book is read when less than this part of the reach is left on a side. */
const MIN_REACH = 0.25
const EDGE_WAIT_MS = 60_000

export type SpotBookReading = {
  rows: BookRows
  /** Middle of the best spot prices. */
  middle: number | null
  live: boolean
  /** Changes with every reading. */
  revision: number
}

let reading: SpotBookReading = { rows: new Map(), middle: null, live: false, revision: 0 }
let book: SpotBook | null = null
/** Changes since the whole book was asked for; `null` while none is. */
let waiting: SpotBookChange[] | null = null
let attempts = 0
let askAt = 0
let publishedAt = 0
let known: { low: number; high: number } | null = null
/** Tells an answer that nobody waits for any more. */
let generation = 0
let subscribers = 0
let leaveChannel: (() => void) | null = null

const update = (next: Partial<SpotBookReading>) => {
  reading = { ...reading, ...next, revision: reading.revision + 1 }
}

function publish() {
  if (!book) return
  const now = Date.now()
  const seconds = (now - publishedAt) / 1000
  const rows = spotBookRows(book)
  const isKnown = known !== null && seconds <= MAX_BREAK_SECONDS
  update({
    rows: isKnown && known ? riseRows(reading.rows, rows, seconds, known) : rows,
    middle: spotBookMiddle(book),
    live: true,
  })
  known = { low: book.low, high: book.high }
  publishedAt = now
}

/** Drops a book that is wrong. Its last rows stay, marked as not live. */
function lose() {
  generation += 1
  book = null
  waiting = null
  if (reading.live) update({ live: false })
}

function ask() {
  const asked = (generation += 1)
  askAt = Date.now() + Math.min(RETRY_MS * 2 ** attempts, MAX_RETRY_MS)
  attempts += 1
  waiting = []
  fetchSpotBookSnapshot().then(
    (snapshot) => {
      if (asked !== generation || !waiting) return
      const next = openSpotBook(snapshot)
      const isWhole = waiting.every((change) => applySpotBookChange(next, change))
      waiting = null
      // Older than the first change: the next change asks again.
      if (!isWhole) return
      book = next
      attempts = 0
      publish()
    },
    () => {
      if (asked === generation) waiting = null
    },
  )
}

function apply(change: SpotBookChange) {
  if (book && !applySpotBookChange(book, change)) lose()
  if (book) publish()
  const { middle } = reading
  const isNearEdge =
    book !== null &&
    middle !== null &&
    Math.min(middle - book.low, book.high - middle) < MIN_REACH * (book.high - book.low) / 2
  if (!waiting && (!book || isNearEdge) && Date.now() >= askAt + (book ? EDGE_WAIT_MS : 0)) ask()
  waiting?.push(change)
}

function stop() {
  leaveChannel?.()
  leaveChannel = null
  lose()
  known = null
  // Who comes back later must not see an old book.
  update({ rows: new Map(), middle: null, live: false })
}

export const binanceSpotBookFeed = {
  read: () => reading,
  /** Keeps the connection open until the returned function is called. */
  open(): () => void {
    subscribers += 1
    leaveChannel ??= subscribeWidgetStream(BINANCE_SPOT_BOOK_CHANNEL, {
      onStateChange: (state) => {
        if (state !== 'open') lose()
      },
      onMessage: (message) => {
        if (message.type === 'event') apply(message.payload as SpotBookChange)
      },
    })
    let isOpen = true
    return () => {
      if (!isOpen) return
      isOpen = false
      subscribers -= 1
      if (subscribers === 0) stop()
    }
  },
}
