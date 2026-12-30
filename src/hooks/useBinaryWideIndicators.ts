import { useEffect, useMemo, useState } from 'react'
import {
  BINARY_WIDE_INDICATOR_IDS,
  isBinaryWideIndicatorId,
  wideIndicatorsStore,
  wideLevelsStore,
  wideLiquidationsStore,
  wideMarksStore,
  wideRsiLookStore,
  wideRsiStore,
  wideVwapDistanceStore,
  type BinaryWideIndicatorId,
} from '@/binaryWideIndicators'
import { BINARY_WINDOWS, binaryWideSettingsStore } from '@/binaryWidgetSettings'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { useWidgetSettingsRegistration } from '@/hooks/useWidgetSettingsRegistration'
import { rsiStrip, vwapDistanceStrip } from '@/lib/binaryStrips'
import { needBinaryMinutes } from '@/market/binaryRoundFeed'
import { buildMarketIndicatorOptions } from '@/market/indicators'
import type { CandleInterval } from '@/market/types'
import type { WidgetSettingsFields } from '@/widgetSettings/types'

const INTERVAL_OPTIONS = BINARY_WINDOWS.map(({ label }) => ({ value: label, label }))

/** Indicators and header controls of the 15min Binary Wide widget. The header is the one of the Perp Chart. */
export function useBinaryWideIndicators({
  panelId,
  isLoading,
  fields,
  windowSecs,
}: {
  panelId: string
  isLoading: boolean
  fields: WidgetSettingsFields
  windowSecs: number
}) {
  const active = usePanelSetting(wideIndicatorsStore, panelId)
  const rsi = usePanelSetting(wideRsiStore, panelId)
  const rsiLook = usePanelSetting(wideRsiLookStore, panelId)
  const vwapDistance = usePanelSetting(wideVwapDistanceStore, panelId)
  const liquidations = usePanelSetting(wideLiquidationsStore, panelId)
  const levels = usePanelSetting(wideLevelsStore, panelId)
  const marks = usePanelSetting(wideMarksStore, panelId)
  const [editing, setEditing] = useState<BinaryWideIndicatorId | null>(null)

  const strips = useMemo(
    () => ({
      rsi: active.includes('rsi') ? rsiStrip(rsi, rsiLook.rsi) : null,
      vwapDistance: active.includes('rolling-vwap-distance') ? vwapDistanceStrip(vwapDistance) : null,
    }),
    [active, rsi, rsiLook, vwapDistance],
  )
  const minutesNeeded = Math.max(
    strips.rsi?.minutesNeeded ?? 0,
    strips.vwapDistance?.minutesNeeded ?? 0,
  )
  useEffect(() => needBinaryMinutes(minutesNeeded), [minutesNeeded])

  const registration = useMemo(() => {
    const interval: CandleInterval =
      BINARY_WINDOWS.find(({ secs }) => secs === windowSecs)?.label ?? '15m'
    return {
      panelId,
      disabled: isLoading,
      fields,
      marketInterval: interval,
      marketIntervalOptions: INTERVAL_OPTIONS,
      onMarketIntervalChange: (next: CandleInterval) => {
        const secs = BINARY_WINDOWS.find(({ label }) => label === next)?.secs
        if (secs) binaryWideSettingsStore.set(panelId, { windowSecs: secs })
      },
      marketIndicators: active,
      marketIndicatorOptions: buildMarketIndicatorOptions(interval, 'binance').filter(
        ({ value }) => isBinaryWideIndicatorId(value),
      ),
      onMarketIndicatorsChange: (next: readonly string[]) =>
        wideIndicatorsStore.set(
          panelId,
          BINARY_WIDE_INDICATOR_IDS.filter((id) => next.includes(id)),
        ),
      onMarketIndicatorSettingsClick: (id: string) => {
        if (isBinaryWideIndicatorId(id)) setEditing(id)
      },
    }
  }, [isLoading, panelId, fields, windowSecs, active])
  useWidgetSettingsRegistration(registration)

  const isOn = (id: BinaryWideIndicatorId) => active.includes(id)
  return {
    strips,
    liquidations: isOn('aggregated-liquidations') ? liquidations : null,
    levels: isOn('liquidation-levels') ? levels : null,
    marks: isOn('liquidation-event-marks') ? marks : null,
    editing,
    setEditing,
  }
}

export type BinaryWideIndicators = ReturnType<typeof useBinaryWideIndicators>
