import { useSyncExternalStore } from 'react'
import { liveLiquidations } from '@/market/liquidationBuckets'
import type { LiquidationCoverage } from '@/market/liveLiquidations'

const stayOff = () => () => {}
const readNone = () => null

/**
 * What is missing among the liquidations this page received. `null` while `isOn` is false, and in
 * `relay` mode, where the backend has the history.
 */
export function useLiquidationCoverage(isOn: boolean): LiquidationCoverage | null {
  const source = isOn ? liveLiquidations : null
  return useSyncExternalStore(source?.subscribe ?? stayOff, source?.coverage ?? readNone, readNone)
}
