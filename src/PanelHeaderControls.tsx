import { usePanelSetting } from '@/hooks/usePanelSetting'
import { useWidgetSettings } from '@/hooks/useWidgetSettings'
import { MARKET_EXCHANGE_OPTIONS } from '@/marketExchanges'
import { MARKET_INTERVAL_OPTIONS } from '@/marketIntervalStorage'
import { isExamplePositionWallet, positionWalletStore } from '@/market/positionWallet'
import type { CandleInterval, MarketExchange } from '@/market/types'
import { HeaderChartNote } from '@/widgetSettings/HeaderChartNote'
import { HeaderChartSettingsMenu } from '@/widgetSettings/HeaderChartSettingsMenu'
import { HeaderIndicatorsMenu } from '@/widgetSettings/HeaderIndicatorsMenu'
import { HeaderToolsMenu } from '@/widgetSettings/HeaderToolsMenu'
import { HeaderSelect } from '@/widgetSettings/HeaderSelect'

type PanelHeaderControlsProps = {
  panelId: string
  onClone: (panelId: string) => void
}

export function PanelHeaderControls({ panelId, onClone }: PanelHeaderControlsProps) {
  const { getSettings, settingsRevision } = useWidgetSettings()
  void settingsRevision
  const wallet = usePanelSetting(positionWalletStore, panelId)

  const settings = getSettings(panelId)
  if (!settings) return null

  // Above the panel's invisible resize handles (z-50), which would swallow clicks.
  return (
    <div
      className="panel-controls relative z-[51] flex min-w-0 shrink cursor-default items-center gap-1 overflow-x-auto [&_button]:cursor-pointer"
      onPointerDown={(event) => {
        // A dialog opened from here bubbles through React too, but its presses must
        // still reach the document: that is how Radix closes it on an outside click.
        if (event.currentTarget.contains(event.target as Node)) event.stopPropagation()
      }}
    >
      {settings.fields.exchange &&
        settings.marketExchange &&
        settings.onMarketExchangeChange && (
          <HeaderSelect
            id={`${panelId}-exchange`}
            aria-label="Exchange"
            value={settings.marketExchange}
            placeholder="Exchange"
            disabled={settings.disabled}
            className="w-[3.25rem]"
            options={MARKET_EXCHANGE_OPTIONS.map((option) => ({
              value: option.value,
              label: option.label,
            }))}
            onValueChange={(value) =>
              settings.onMarketExchangeChange?.(value as MarketExchange)
            }
          />
        )}

      {settings.fields.interval && (
        <HeaderSelect
          id={`${panelId}-interval`}
          aria-label="Interval"
          value={settings.marketInterval}
          placeholder="Interval"
          disabled={settings.disabled}
          className="w-[4.25rem]"
          options={(settings.marketIntervalOptions ?? MARKET_INTERVAL_OPTIONS).map((option) => ({
            value: option.value,
            label: option.label,
          }))}
          onValueChange={(value) =>
            settings.onMarketIntervalChange?.(value as CandleInterval)
          }
        />
      )}

      {settings.fields.indicators &&
        settings.marketIndicatorOptions &&
        settings.marketIndicators &&
        settings.onMarketIndicatorsChange && (
          <HeaderIndicatorsMenu
            id={`${panelId}-indicators`}
            disabled={settings.disabled}
            options={settings.marketIndicatorOptions}
            activeIndicators={settings.marketIndicators}
            onActiveIndicatorsChange={settings.onMarketIndicatorsChange}
            positionMarkersEnabled={settings.marketPositionMarkersEnabled === true}
            onPositionMarkersChange={settings.onMarketPositionMarkersChange}
            onPositionMarkersSettingsClick={
              settings.onMarketPositionMarkersSettingsClick
            }
            positionMarkersDetail={isExamplePositionWallet(wallet) ? 'Example wallet' : undefined}
            marketInterval={settings.marketInterval}
            rollingVwapInstances={settings.rollingVwapInstances}
            onRollingVwapAdd={settings.onRollingVwapAdd}
            onRollingVwapToggle={settings.onRollingVwapToggle}
            onRollingVwapSettingsClick={settings.onRollingVwapSettingsClick}
            onRollingVwapDelete={settings.onRollingVwapDelete}
            onRollingVwapLockToggle={settings.onRollingVwapLockToggle}
            onMarketIndicatorSettingsClick={settings.onMarketIndicatorSettingsClick}
            volumeProfile={settings.volumeProfile}
          />
        )}

      {settings.fields.tools === true &&
        settings.fixedRangeVolumeProfileInstances &&
        settings.onFixedRangeVolumeProfileArm &&
        settings.onFixedRangeVolumeProfileDelete &&
        settings.rectangleInstances &&
        settings.onRectangleArm &&
        settings.onRectangleDelete &&
        settings.onRectangleLockToggle &&
        settings.onRectangleFillColorChange &&
        settings.onRectangleFillOpacityChange &&
        settings.lineInstances &&
        settings.onLineArm &&
        settings.onLineDelete &&
        settings.anchoredVwapInstances &&
        settings.onAnchoredVwapArm &&
        settings.onAnchoredVwapDelete && (
          <HeaderToolsMenu
            id={`${panelId}-tools`}
            disabled={settings.disabled}
            fixedRangeVolumeProfileInstances={settings.fixedRangeVolumeProfileInstances}
            onFixedRangeVolumeProfileArm={settings.onFixedRangeVolumeProfileArm}
            onFixedRangeVolumeProfileDelete={settings.onFixedRangeVolumeProfileDelete}
            rectangleInstances={settings.rectangleInstances}
            onRectangleArm={settings.onRectangleArm}
            onRectangleDelete={settings.onRectangleDelete}
            onRectangleLockToggle={settings.onRectangleLockToggle}
            onRectangleFillColorChange={settings.onRectangleFillColorChange}
            onRectangleFillOpacityChange={settings.onRectangleFillOpacityChange}
            lineInstances={settings.lineInstances}
            onLineArm={settings.onLineArm}
            onLineDelete={settings.onLineDelete}
            onFixedRangeVolumeProfileToggle={settings.onFixedRangeVolumeProfileToggle}
            onFixedRangeVolumeProfileLockToggle={settings.onFixedRangeVolumeProfileLockToggle}
            onRectangleVisibilityToggle={settings.onRectangleVisibilityToggle}
            onLineLockToggle={settings.onLineLockToggle}
            onLineVisibilityToggle={settings.onLineVisibilityToggle}
            onLineStrokeColorChange={settings.onLineStrokeColorChange}
            onLineStrokeOpacityChange={settings.onLineStrokeOpacityChange}
            onLineWidthChange={settings.onLineWidthChange}
            onLineStyleChange={settings.onLineStyleChange}
            anchoredVwapInstances={settings.anchoredVwapInstances}
            onAnchoredVwapArm={settings.onAnchoredVwapArm}
            onAnchoredVwapDelete={settings.onAnchoredVwapDelete}
            onAnchoredVwapLockToggle={settings.onAnchoredVwapLockToggle}
            onAnchoredVwapVisibilityToggle={settings.onAnchoredVwapVisibilityToggle}
            lastDeletedDrawing={settings.lastDeletedDrawing}
            onUndoDrawingDelete={settings.onUndoDrawingDelete}
            chartObjectSettingsTarget={settings.chartObjectSettingsTarget}
            onChartObjectSettingsTargetChange={settings.onChartObjectSettingsTargetChange}
          />
        )}

      {(settings.fields.exchange || settings.fields.chartMenu) && (
        <>
          <HeaderChartSettingsMenu
            panelId={panelId}
            hasCandles={settings.fields.chartMenu !== true}
            onClone={onClone}
          />
          <HeaderChartNote panelId={panelId} />
        </>
      )}
    </div>
  )
}
