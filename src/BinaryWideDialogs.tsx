import {
  wideLevelsStore,
  wideLiquidationsStore,
  wideMarksStore,
  wideRsiLookStore,
  wideRsiStore,
  wideVwapDistanceStore,
} from '@/binaryWideIndicators'
import { BinaryVolumeProfileDialog } from '@/BinaryVolumeProfileDialog'
import { binaryVolumeProfileStore } from '@/binaryWidgetSettings'
import type { BinaryWideEditing } from '@/hooks/useBinaryWideIndicators'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { DEFAULT_STRIP_COLOR } from '@/lib/binaryStrips'
import { AggregatedLiquidationsSettingsDialog } from '@/market/AggregatedLiquidationsSettingsDialog'
import {
  DEFAULT_LINE_CHART_STROKE_STYLE,
  DEFAULT_LINE_CHART_STROKE_WIDTH,
} from '@/market/lineChartStroke'
import { LiquidationEventMarksSettingsDialog } from '@/market/LiquidationEventMarksSettingsDialog'
import { PriceLevelsSettingsDialog } from '@/market/PriceLevelsSettingsDialog'
import { RollingVwapDistanceSettingsDialog } from '@/market/RollingVwapDistanceSettingsDialog'
import { withThemeDefaults } from '@/market/themeDefaultColors'
import { MarketIndicatorStyleDialog } from '@/widgetSettings/MarketIndicatorStyleDialog'

/** The Perp Chart's settings dialogs for the indicators of 15min Binary Wide. */
export function BinaryWideDialogs({
  panelId,
  editing,
  onClose,
}: {
  panelId: string
  editing: BinaryWideEditing | null
  onClose: () => void
}) {
  const rsi = usePanelSetting(wideRsiStore, panelId)
  const rsiLook = usePanelSetting(wideRsiLookStore, panelId)
  const vwapDistance = usePanelSetting(wideVwapDistanceStore, panelId)
  const liquidations = usePanelSetting(wideLiquidationsStore, panelId)
  const levels = usePanelSetting(wideLevelsStore, panelId)
  const marks = usePanelSetting(wideMarksStore, panelId)
  const volumeProfile = usePanelSetting(binaryVolumeProfileStore, panelId)
  const common = {
    returnFocusId: `${panelId}-indicators`,
    onOpenChange: (open: boolean) => {
      if (!open) onClose()
    },
  }
  return (
    <>
      <MarketIndicatorStyleDialog
        {...common}
        indicatorId={editing === 'rsi' ? 'rsi' : null}
        presentation={rsiLook.rsi}
        seriesColors={[withThemeDefaults(DEFAULT_STRIP_COLOR)]}
        seriesLineWidths={[DEFAULT_LINE_CHART_STROKE_WIDTH]}
        seriesLineStyles={[DEFAULT_LINE_CHART_STROKE_STYLE]}
        rsiSettings={rsi}
        onPresentationChange={(_, next) => wideRsiLookStore.set(panelId, { rsi: next })}
        onRsiSettingsChange={(next) => wideRsiStore.set(panelId, next)}
      />
      <RollingVwapDistanceSettingsDialog
        {...common}
        open={editing === 'rolling-vwap-distance'}
        settings={vwapDistance}
        onSave={(next) => wideVwapDistanceStore.set(panelId, next)}
      />
      <AggregatedLiquidationsSettingsDialog
        {...common}
        open={editing === 'aggregated-liquidations'}
        settings={liquidations}
        onSettingsChange={(next) => wideLiquidationsStore.set(panelId, next)}
      />
      <PriceLevelsSettingsDialog
        {...common}
        kind="liquidation"
        open={editing === 'liquidation-levels'}
        settings={levels}
        onSave={(next) => wideLevelsStore.set(panelId, next)}
      />
      <LiquidationEventMarksSettingsDialog
        {...common}
        open={editing === 'liquidation-event-marks'}
        settings={marks}
        onSettingsChange={(next) => wideMarksStore.set(panelId, next)}
      />
      <BinaryVolumeProfileDialog
        {...common}
        open={editing === 'volume-profile'}
        settings={volumeProfile}
        onSave={(next) => binaryVolumeProfileStore.set(panelId, next)}
      />
    </>
  )
}
