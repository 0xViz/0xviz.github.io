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
import {
  BINARY_WINDOWS,
  binaryVolumeProfileStore,
  binaryWideSettingsStore,
} from '@/binaryWidgetSettings'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { useWidgetSettingsRegistration } from '@/hooks/useWidgetSettingsRegistration'
import { rsiStrip, vwapDistanceStrip } from '@/lib/binaryStrips'
import { profileMinutes } from '@/lib/binaryVolumeProfile'
import { binaryRoundFeed } from '@/market/binaryRoundFeed'
import { buildMarketIndicatorOptions } from '@/market/indicators'
import type { CandleInterval, MarketExchange } from '@/market/types'
import type { WidgetSettingsFields } from '@/widgetSettings/types'

/** What a settings dialog can be open for. */
export type BinaryWideEditing = BinaryWideIndicatorId | 'volume-profile'

const INTERVAL_OPTIONS = BINARY_WINDOWS.map(({ label }) => ({ value: label, label }))

/** Indicators and header controls of the 15min Binary Wide widget. The header is the one of the Perp Chart. */
export function useBinaryWideIndicators({
  panelId,
  fields,
  exchange,
  windowSecs,
  hasVolumeProfile,
}: {
  panelId: string
  fields: WidgetSettingsFields
  exchange: MarketExchange
  windowSecs: number
  /** Whether the widget has room for it. */
  hasVolumeProfile: boolean
}) {
  const active = usePanelSetting(wideIndicatorsStore, panelId)
  const rsi = usePanelSetting(wideRsiStore, panelId)
  const rsiLook = usePanelSetting(wideRsiLookStore, panelId)
  const vwapDistance = usePanelSetting(wideVwapDistanceStore, panelId)
  const liquidations = usePanelSetting(wideLiquidationsStore, panelId)
  const levels = usePanelSetting(wideLevelsStore, panelId)
  const marks = usePanelSetting(wideMarksStore, panelId)
  const profile = usePanelSetting(binaryVolumeProfileStore, panelId)
  const [editing, setEditing] = useState<BinaryWideEditing | null>(null)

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
    // Also while the profile is hidden: the chart shows as many candles.
    hasVolumeProfile ? profileMinutes(profile.candles) : 0,
  )
  useEffect(
    () => binaryRoundFeed(exchange).needMinutes(minutesNeeded),
    [exchange, minutesNeeded],
  )

  const registration = useMemo(() => {
    const interval: CandleInterval =
      BINARY_WINDOWS.find(({ secs }) => secs === windowSecs)?.label ?? '15m'
    return {
      panelId,
      // Also while loading: the other exchange may be the one that can be reached.
      disabled: false,
      fields,
      marketExchange: exchange,
      onMarketExchangeChange: (next: MarketExchange) =>
        binaryWideSettingsStore.set(panelId, { exchange: next, windowSecs }),
      marketInterval: interval,
      marketIntervalOptions: INTERVAL_OPTIONS,
      onMarketIntervalChange: (next: CandleInterval) => {
        const secs = BINARY_WINDOWS.find(({ label }) => label === next)?.secs
        if (secs) binaryWideSettingsStore.set(panelId, { exchange, windowSecs: secs })
      },
      marketIndicators: active,
      marketIndicatorOptions: buildMarketIndicatorOptions(interval, exchange).filter(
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
      volumeProfile: hasVolumeProfile
        ? {
            label: 'Volume Profile',
            isShown: profile.isShown,
            onToggle: () =>
              binaryVolumeProfileStore.set(panelId, { ...profile, isShown: !profile.isShown }),
            onSettings: () => setEditing('volume-profile'),
          }
        : undefined,
    }
  }, [panelId, fields, exchange, windowSecs, active, hasVolumeProfile, profile])
  useWidgetSettingsRegistration(registration)

  const isOn = (id: BinaryWideIndicatorId) => active.includes(id)
  return {
    strips,
    liquidations: isOn('aggregated-liquidations') ? liquidations : null,
    levels: isOn('liquidation-levels') ? levels : null,
    marks: isOn('liquidation-event-marks') ? marks : null,
    volumeProfile: hasVolumeProfile && profile.isShown ? profile : null,
    /** 15-minute candles of the volume profile and on the chart, the one of the round included. */
    candleCount: profile.candles,
    editing,
    setEditing,
  }
}

export type BinaryWideIndicators = ReturnType<typeof useBinaryWideIndicators>
