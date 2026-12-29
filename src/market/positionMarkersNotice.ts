import { formatSeriesLabel } from '../lib/formatTime.ts'

/** How far reading the wallet's fills for the loaded chart range got. */
export type AccountFillsLoad =
  | { status: 'loading' }
  | { status: 'complete' }
  /** Read from the oldest fill on until `loadedUntil` (ms); there were too many for the rest. */
  | { status: 'partial'; loadedUntil: number | null }
  /** A failure or a wallet that needs attention, in words. */
  | { status: 'message'; message: string }

/** Why Position Markers shows nothing, or not everything; `null` when there is nothing to say. */
export function positionMarkersNotice(load: AccountFillsLoad, hasMarkers: boolean): string | null {
  switch (load.status) {
    case 'loading':
      return null
    case 'message':
      return load.message
    case 'complete':
      return hasMarkers ? null : 'Position Markers: no BTC fills in this range'
    case 'partial': {
      if (!hasMarkers) {
        return 'Position Markers: no BTC fills found, but this wallet has too many fills to check them all'
      }
      const since =
        load.loadedUntil === null ? '' : ` after ${formatSeriesLabel(load.loadedUntil)}`
      return `Position Markers: some can be missing${since}, this wallet has too many fills to load them all`
    }
  }
}
