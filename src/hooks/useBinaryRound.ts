import { useSyncExternalStore } from 'react'
import {
  readBinaryRound,
  subscribeBinaryRound,
  type BinaryRoundReading,
} from '@/market/binaryRoundFeed'

export function useBinaryRound(): BinaryRoundReading {
  return useSyncExternalStore(subscribeBinaryRound, readBinaryRound, readBinaryRound)
}
