import type { MarketIndicatorId } from '@/market/indicators'
import type { FixedRangeVolumeProfileInstance } from '@/market/fixedRangeVolumeProfileInstances'
import type { LineInstance } from '@/market/lineInstances'
import type { RectangleInstance } from '@/market/rectangleInstances'
import type { AnchoredVwapInstance } from '@/market/anchoredVwapInstances'
import type { RollingVwapInstance } from '@/market/rollingVwapInstances'
import type { ChartObjectSettingsTarget } from '@/market/chartObjectSettingsTypes'
import type { LineChartStrokeStyle, LineChartStrokeWidth } from '@/market/lineChartStroke'
import type { CandleInterval, MarketExchange } from '@/market/types'

export type WidgetSettingsFields = {
  exchange?: boolean
  interval: boolean
  indicators: boolean
  tools?: boolean
  /** Chart settings menu and chart note of a chart without a candle series; a Perp Chart always has them. */
  chartMenu?: boolean
}

/** An indicator only one widget has. */
export type IndicatorMenuRow = {
  label: string
  isShown: boolean
  onToggle: () => void
  onSettings: () => void
}

export type WidgetSettingsRegistration = {
  panelId: string
  disabled: boolean
  fields: WidgetSettingsFields
  marketExchange?: MarketExchange
  onMarketExchangeChange?: (exchange: MarketExchange) => void
  marketInterval?: CandleInterval
  /** Instead of every candle interval. */
  marketIntervalOptions?: { value: CandleInterval; label: string }[]
  onMarketIntervalChange?: (interval: CandleInterval) => void
  marketIndicators?: MarketIndicatorId[]
  marketPositionMarkersEnabled?: boolean
  onMarketPositionMarkersChange?: (enabled: boolean) => void
  onMarketPositionMarkersSettingsClick?: () => void
  marketIndicatorOptions?: {
    value: MarketIndicatorId
    label: string
    disabled?: boolean
  }[]
  onMarketIndicatorsChange?: (indicators: MarketIndicatorId[]) => void
  /** Volume profile of 15min Binary Zoom; the one of the Perp Chart is a tool. */
  volumeProfile?: IndicatorMenuRow
  rollingVwapInstances?: RollingVwapInstance[]
  onRollingVwapAdd?: () => void
  onRollingVwapToggle?: (instanceId: string, enabled: boolean) => void
  onRollingVwapSettingsClick?: (instanceId: string) => void
  onRollingVwapDelete?: (instanceId: string) => void
  onRollingVwapLockToggle?: (instanceId: string, locked: boolean) => void
  onMarketIndicatorSettingsClick?: (indicatorId: MarketIndicatorId) => void
  fixedRangeVolumeProfileInstances?: FixedRangeVolumeProfileInstance[]
  onFixedRangeVolumeProfileArm?: () => void
  onFixedRangeVolumeProfileDelete?: (instanceId: string) => void
  onFixedRangeVolumeProfileToggle?: (instanceId: string, enabled: boolean) => void
  onFixedRangeVolumeProfileLockToggle?: (instanceId: string, locked: boolean) => void
  rectangleInstances?: RectangleInstance[]
  onRectangleArm?: () => void
  onRectangleDelete?: (instanceId: string) => void
  onRectangleLockToggle?: (instanceId: string, locked: boolean) => void
  onRectangleVisibilityToggle?: (instanceId: string, hidden: boolean) => void
  onRectangleFillColorChange?: (instanceId: string, fillColor: string) => void
  onRectangleFillOpacityChange?: (instanceId: string, fillOpacity: number) => void
  lineInstances?: LineInstance[]
  onLineArm?: () => void
  onLineDelete?: (instanceId: string) => void
  onLineLockToggle?: (instanceId: string, locked: boolean) => void
  onLineVisibilityToggle?: (instanceId: string, hidden: boolean) => void
  onLineStrokeColorChange?: (instanceId: string, strokeColor: string) => void
  onLineStrokeOpacityChange?: (instanceId: string, strokeOpacity: number) => void
  onLineWidthChange?: (instanceId: string, lineWidth: LineChartStrokeWidth) => void
  onLineStyleChange?: (instanceId: string, lineStyle: LineChartStrokeStyle) => void
  anchoredVwapInstances?: AnchoredVwapInstance[]
  onAnchoredVwapArm?: () => void
  onAnchoredVwapDelete?: (instanceId: string) => void
  onAnchoredVwapLockToggle?: (instanceId: string, locked: boolean) => void
  onAnchoredVwapVisibilityToggle?: (instanceId: string, hidden: boolean) => void
  /** Name of the drawing `onUndoDrawingDelete` brings back, `null` when there is none. */
  lastDeletedDrawing?: string | null
  onUndoDrawingDelete?: () => void
  chartObjectSettingsTarget?: ChartObjectSettingsTarget | null
  onChartObjectSettingsTargetChange?: (target: ChartObjectSettingsTarget | null) => void
}
