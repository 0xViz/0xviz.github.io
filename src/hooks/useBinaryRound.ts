import { useSyncExternalStore } from 'react'
import { binaryRoundFeed, type BinaryRoundReading } from '@/market/binaryRoundFeed'
import type { MarketExchange } from '@/market/types'

export function useBinaryRound(exchange: MarketExchange): BinaryRoundReading {
  const { subscribe, read } = binaryRoundFeed(exchange)
  return useSyncExternalStore(subscribe, read, read)
}
