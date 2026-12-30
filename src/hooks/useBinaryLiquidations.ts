import { useMemo, useSyncExternalStore } from 'react'
import type { AggregatedLiquidationEvent } from '@/market/aggregatedLiquidations'
import {
  readBinaryLiquidations,
  subscribeBinaryLiquidations,
} from '@/market/binaryLiquidationsFeed'

const NONE: AggregatedLiquidationEvent[] = []
const stayOff = () => () => {}
const readNone = () => NONE

/** Recent liquidations of at least `minUsd`; `null` reads nothing. */
export function useBinaryLiquidations(minUsd: number | null): AggregatedLiquidationEvent[] {
  const isOn = minUsd !== null
  const events = useSyncExternalStore(
    isOn ? subscribeBinaryLiquidations : stayOff,
    isOn ? readBinaryLiquidations : readNone,
    readNone,
  )
  return useMemo(() => events.filter(({ notional }) => notional >= (minUsd ?? 0)), [events, minUsd])
}
