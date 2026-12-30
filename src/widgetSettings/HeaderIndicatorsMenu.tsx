import { useState } from 'react'
import { ChartBarIcon, ChartLineIcon, CrosshairIcon, PlusIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  MARKET_INDICATOR_GROUP,
  MARKET_INDICATOR_GROUPS,
  indicatorIntervalReason,
  isIndicatorSupportedOnInterval,
  type MarketIndicatorId,
} from '@/market/indicators'
import { rollingVwapInstanceDisplayLabel, type RollingVwapInstance } from '@/market/rollingVwapInstances'
import {
  rollingVwapSettingsTimeframeCompatibility,
  rollingVwapTimeframeCompatibilityReason,
} from '@/market/rollingVwapMinimumTimeframe'
import type { CandleInterval } from '@/market/types'
import { ChartObjectListRow } from '@/widgetSettings/ChartObjectListRow'
import { marketIndicatorIcon, numberedChartObjectIcon } from '@/widgetSettings/chartObjectIcons'
import {
  runIndicatorSettingsGearClick,
  runMenuSettingsClick,
  toggleMarketIndicatorSelection,
} from '@/widgetSettings/headerIndicatorMenuActions'
import { HeaderIconTooltip } from '@/widgetSettings/HeaderIconTooltip'
import { HEADER_ICON_TRIGGER_CLASS } from '@/widgetSettings/HeaderSelect'
import { MenuMoreBelow } from '@/widgetSettings/MenuMoreBelow'
import type { IndicatorMenuRow } from '@/widgetSettings/types'

const GROUP_HEADING_CLASS =
  'flex min-h-6 items-center justify-between gap-1 pt-1 pl-1.5 text-xs font-medium text-muted-foreground'

type IndicatorOption = {
  value: MarketIndicatorId
  label: string
  disabled?: boolean
}

type HeaderIndicatorsMenuProps = {
  id: string
  disabled?: boolean
  options: IndicatorOption[]
  activeIndicators: MarketIndicatorId[]
  onActiveIndicatorsChange?: (indicators: MarketIndicatorId[]) => void
  positionMarkersEnabled?: boolean
  onPositionMarkersChange?: (enabled: boolean) => void
  onPositionMarkersSettingsClick?: () => void
  positionMarkersDetail?: string
  marketInterval?: CandleInterval
  rollingVwapInstances?: RollingVwapInstance[]
  onRollingVwapAdd?: () => void
  onRollingVwapToggle?: (instanceId: string, enabled: boolean) => void
  onRollingVwapSettingsClick?: (instanceId: string) => void
  onRollingVwapDelete?: (instanceId: string) => void
  onRollingVwapLockToggle?: (instanceId: string, locked: boolean) => void
  onMarketIndicatorSettingsClick?: (indicatorId: MarketIndicatorId) => void
  volumeProfile?: IndicatorMenuRow
}

export function HeaderIndicatorsMenu({
  id,
  disabled = false,
  options,
  activeIndicators,
  onActiveIndicatorsChange,
  positionMarkersEnabled = false,
  onPositionMarkersChange,
  onPositionMarkersSettingsClick,
  positionMarkersDetail,
  marketInterval = '1m',
  rollingVwapInstances = [],
  onRollingVwapAdd,
  onRollingVwapToggle,
  onRollingVwapSettingsClick,
  onRollingVwapDelete,
  onRollingVwapLockToggle,
  onMarketIndicatorSettingsClick,
  volumeProfile,
}: HeaderIndicatorsMenuProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const activeSet = new Set(activeIndicators)
  const singletonOptions = options.filter((option) => option.value !== 'rolling-vwap')
  const rollingSupported = isIndicatorSupportedOnInterval('rolling-vwap', marketInterval)
  const groups = MARKET_INDICATOR_GROUPS.filter(
    (group) =>
      (group === 'Rolling VWAP' && onRollingVwapAdd) ||
      singletonOptions.some((option) => MARKET_INDICATOR_GROUP[option.value] === group),
  )
  const isDisabled = disabled || (singletonOptions.length === 0 && !onRollingVwapAdd)

  const toggleIndicator = (
    indicatorId: MarketIndicatorId,
    checked: boolean,
    optionDisabled: boolean,
  ) => {
    if (!onActiveIndicatorsChange || disabled || optionDisabled) return
    onActiveIndicatorsChange(
      toggleMarketIndicatorSelection(activeIndicators, indicatorId, checked),
    )
  }

  const renderOption = (option: IndicatorOption) => {
    const Icon = marketIndicatorIcon(option.value)
    const isActive = activeSet.has(option.value)
    return (
      <ChartObjectListRow
        key={option.value}
        icon={Icon}
        label={option.label}
        detail={indicatorIntervalReason(option.value, marketInterval) ?? undefined}
        hidden={!isActive}
        disabled={disabled || option.disabled === true}
        onToggleHidden={() =>
          toggleIndicator(option.value, !isActive, option.disabled === true)
        }
        onSettings={
          onMarketIndicatorSettingsClick
            ? () =>
                runIndicatorSettingsGearClick({
                  indicatorId: option.value,
                  closeDropdown: () => setMenuOpen(false),
                  onIndicatorSettingsClick: onMarketIndicatorSettingsClick,
                })
            : undefined
        }
      />
    )
  }

  const renderRollingVwap = (instance: RollingVwapInstance) => {
    const compatibility = rollingVwapSettingsTimeframeCompatibility(
      instance.settings.fixedTimePeriod,
      marketInterval,
    )
    const unsupportedReason = rollingVwapTimeframeCompatibilityReason(compatibility)
    const label = rollingVwapInstanceDisplayLabel(instance)
    return (
      <ChartObjectListRow
        key={instance.id}
        icon={numberedChartObjectIcon('rolling-vwap')}
        label={unsupportedReason ? `${label} · ${unsupportedReason}` : label}
        hidden={!instance.enabled || !compatibility.supported}
        locked={instance.locked === true}
        disabled={disabled || !rollingSupported}
        toggleHiddenDisabled={!compatibility.supported}
        onToggleHidden={
          onRollingVwapToggle
            ? () => onRollingVwapToggle(instance.id, !instance.enabled)
            : undefined
        }
        onToggleLocked={
          onRollingVwapLockToggle
            ? () => onRollingVwapLockToggle(instance.id, instance.locked !== true)
            : undefined
        }
        onSettings={
          onRollingVwapSettingsClick
            ? () =>
                runIndicatorSettingsGearClick({
                  indicatorId: 'rolling-vwap',
                  closeDropdown: () => setMenuOpen(false),
                  onIndicatorSettingsClick: () => onRollingVwapSettingsClick(instance.id),
                })
            : undefined
        }
        onDelete={onRollingVwapDelete ? () => onRollingVwapDelete(instance.id) : undefined}
      />
    )
  }

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <HeaderIconTooltip label="Indicators">
        <DropdownMenuTrigger
          id={id}
          disabled={isDisabled}
          aria-label="Indicators"
          className={HEADER_ICON_TRIGGER_CLASS}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => event.stopPropagation()}
        >
          <ChartLineIcon className="size-3.5" />
        </DropdownMenuTrigger>
      </HeaderIconTooltip>
      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={4}
        collisionPadding={8}
        className="z-[200] w-auto max-w-[22rem]"
      >
        {groups.map((group) => (
          <DropdownMenuGroup key={group} aria-label={group}>
            <div className={GROUP_HEADING_CLASS}>
              {group}
              {group === 'Rolling VWAP' && onRollingVwapAdd && (
                <button
                  type="button"
                  aria-label="Add Rolling VWAP"
                  disabled={disabled || !rollingSupported}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-50"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    onRollingVwapAdd()
                  }}
                >
                  <PlusIcon className="size-3.5" />
                </button>
              )}
            </div>
            {group === 'Rolling VWAP' && rollingVwapInstances.map(renderRollingVwap)}
            {singletonOptions
              .filter((option) => MARKET_INDICATOR_GROUP[option.value] === group)
              .map(renderOption)}
          </DropdownMenuGroup>
        ))}

        {volumeProfile && (
          <DropdownMenuGroup aria-label="Volume">
            <div className={GROUP_HEADING_CLASS}>Volume</div>
            <ChartObjectListRow
              icon={ChartBarIcon}
              label={volumeProfile.label}
              hidden={!volumeProfile.isShown}
              disabled={disabled}
              onToggleHidden={volumeProfile.onToggle}
              onSettings={() =>
                runMenuSettingsClick({
                  closeDropdown: () => setMenuOpen(false),
                  onSettingsClick: volumeProfile.onSettings,
                })
              }
            />
          </DropdownMenuGroup>
        )}

        {onPositionMarkersChange && (
          <DropdownMenuGroup aria-label="Wallet">
            <div className={GROUP_HEADING_CLASS}>Wallet</div>
            <ChartObjectListRow
              icon={CrosshairIcon}
              label="Position Markers"
              detail={positionMarkersDetail}
              hidden={!positionMarkersEnabled}
              disabled={disabled}
              onToggleHidden={() =>
                onPositionMarkersChange(!positionMarkersEnabled)
              }
              onSettings={
                onPositionMarkersSettingsClick
                  ? () =>
                      runMenuSettingsClick({
                        closeDropdown: () => setMenuOpen(false),
                        onSettingsClick: onPositionMarkersSettingsClick,
                      })
                  : undefined
              }
            />
          </DropdownMenuGroup>
        )}
        <MenuMoreBelow />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
