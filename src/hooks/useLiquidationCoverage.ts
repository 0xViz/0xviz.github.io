import { useSyncExternalStore } from 'react'
import { liveLiquidations } from '@/market/liquidationBuckets'
import type { LiquidationCoverage } from '@/market/liveLiquidations'

const NONE: LiquidationCoverage = { since: null, gaps: [] }
const stayOff = () => () => {}
const readNone = () => NONE

/** What is missing among the liquidations this page received; empty while `isOn` is false. */
export function useLiquidationCoverage(isOn: boolean): LiquidationCoverage {
  const source = isOn ? liveLiquidations : null
  return useSyncExternalStore(source?.subscribe ?? stayOff, source?.coverage ?? readNone, readNone)
}
