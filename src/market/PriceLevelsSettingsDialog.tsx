import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { useSettingsPreview } from '@/hooks/useSettingsPreview'
import {
  LIQUIDATION_LEVELS_MAX_WIDTH_PERCENT,
  LIQUIDATION_LEVELS_MIN_WIDTH_PERCENT,
  LIQUIDATION_LEVELS_WIDTH_STEP_PERCENT,
  sanitizeLiquidationLevelsSettings,
  type LiquidationLevelsSettings,
} from '@/market/liquidationLevelsSettings'
import {
  PRICE_LEVEL_KIND_DESCRIPTION,
  PRICE_LEVEL_KIND_LABEL,
  PRICE_LEVEL_KIND_SLUG,
  PRICE_LEVEL_KIND_SOURCE,
  isTpslKind,
  type PriceLevelKind,
} from '@/market/priceLevelsKind'
import { ColorOpacityField } from '@/widgetSettings/ColorOpacityField'
import {
  CHART_SETTINGS_DIALOG_BODY_CLASS,
  CHART_SETTINGS_DIALOG_CONTENT_CLASS,
  CHART_SETTINGS_DIALOG_OVERLAY_CLASS,
} from '@/widgetSettings/chartSettingsDialogLayout'

type PriceLevelsSettingsDialogProps = {
  kind: PriceLevelKind
  open: boolean
  settings: LiquidationLevelsSettings
  returnFocusId: string
  onOpenChange: (open: boolean) => void
  onSave: (settings: LiquidationLevelsSettings) => void
}

/**
 * Draft-based settings shared by the three live price-level profiles
 * (Liquidation Levels, Stop Loss Levels, Take Profit Levels).
 *
 * A profile is a bar object: each side owns one shared Color + Opacity pair and
 * one bar-extent control, following the chart-object capability matrix. The
 * liquidation kind adds a USD filter, the color of the bars below it and the
 * color of its cumulative line. There is
 * deliberately no Width, Line/Dot, Lock or line-style control — the profiles
 * have no stroke and no movable geometry. The liquidation kind additionally
 * owns two visibility toggles for its cumulative line and symmetric read-out;
 * the trigger-order kinds keep their existing controls unchanged. All edits
 * stay in a local draft; `Cancel`, `X`, `Esc` and outside click discard it, and
 * only `Save` commits through the panel's settings → storage path for that
 * profile.
 */
function PriceLevelsSettingsDialogBody({
  kind,
  settings,
  onCancel,
  onApply,
}: {
  kind: PriceLevelKind
  settings: LiquidationLevelsSettings
  onCancel: () => void
  onApply: (next: LiquidationLevelsSettings) => void
}) {
  const [initial] = useState<LiquidationLevelsSettings>(() => ({
    ...settings,
  }))
  const [draft, setDraft] = useState<LiquidationLevelsSettings>(initial)
  /** An empty filter field keeps the filter the dialog was opened with. */
  const complete = (value: LiquidationLevelsSettings) =>
    sanitizeLiquidationLevelsSettings({
      ...value,
      minHighlightUsd: Number.isFinite(value.minHighlightUsd)
        ? value.minHighlightUsd
        : initial.minHighlightUsd,
    })
  const save = useSettingsPreview(draft, () => onApply(complete(draft)))
  const tpsl = isTpslKind(kind)
  const slug = PRICE_LEVEL_KIND_SLUG[kind]

  const sanitize = () => setDraft(complete)

  return (
    <>
      <div className={CHART_SETTINGS_DIALOG_BODY_CLASS}>
        <FieldGroup>
          <FieldDescription>
            {PRICE_LEVEL_KIND_SOURCE[kind]}.{' '}
            {tpsl
              ? 'Each bar is one resting trigger order at that price, sized by the position it would close — a current picture of waiting orders, not filled trades or a history.'
              : "Each bar is today's open positions whose liquidation price sits at that price — a current profile, not executed liquidation history, and not a candle value."}
          </FieldDescription>

          <FieldGroup className="gap-3 border-t border-border pt-3">
            <p className="text-sm font-medium">Bars</p>
            {!tpsl && (
              <>
                <ColorOpacityField
                  id={`${slug}-neutral-color`}
                  label="Below the filter"
                  color={draft.neutralColor}
                  opacityPercent={draft.neutralOpacityPercent}
                  onColorChange={(neutralColor) =>
                    setDraft((current) => ({ ...current, neutralColor }))
                  }
                  onOpacityChange={(neutralOpacityPercent) =>
                    setDraft((current) => ({ ...current, neutralOpacityPercent }))
                  }
                />
                <Field>
                  <FieldLabel htmlFor={`${slug}-min-highlight`}>Filter (USD)</FieldLabel>
                  <Input
                    id={`${slug}-min-highlight`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={100_000}
                    className="tabular-nums"
                    value={Number.isFinite(draft.minHighlightUsd) ? draft.minHighlightUsd : ''}
                    onChange={(event) => {
                      const { value } = event.target
                      setDraft((current) => ({
                        ...current,
                        minHighlightUsd: value.trim() === '' ? Number.NaN : Number(value),
                      }))
                    }}
                    onBlur={sanitize}
                  />
                  <FieldDescription>
                    A bar worth at least this much gets its long or short color. Zooming out puts
                    more positions into one bar, so more bars pass. 0 colors every bar.
                  </FieldDescription>
                </Field>
              </>
            )}
            <ColorOpacityField
              id={`${slug}-long-color`}
              label={tpsl ? 'Closes long (sell)' : 'Long above the filter'}
              color={draft.longColor}
              opacityPercent={draft.longOpacityPercent}
              onColorChange={(longColor) =>
                setDraft((current) => ({ ...current, longColor }))
              }
              onOpacityChange={(longOpacityPercent) =>
                setDraft((current) => ({ ...current, longOpacityPercent }))
              }
            />
            <ColorOpacityField
              id={`${slug}-short-color`}
              label={tpsl ? 'Closes short (buy)' : 'Short above the filter'}
              color={draft.shortColor}
              opacityPercent={draft.shortOpacityPercent}
              onColorChange={(shortColor) =>
                setDraft((current) => ({ ...current, shortColor }))
              }
              onOpacityChange={(shortOpacityPercent) =>
                setDraft((current) => ({ ...current, shortOpacityPercent }))
              }
            />
            <FieldDescription>
              {tpsl
                ? 'The side is the position the order would close, taken from the feed’s signed position size (a sell closes a long, a buy closes a short). Bar length is the position-covered size, never the raw order size alone.'
                : 'Both sides share one magnitude scale, so equal bar length means equal open size on either side.'}
            </FieldDescription>
          </FieldGroup>

          {!tpsl && (
            <FieldGroup className="gap-3 border-t border-border pt-3">
              <p className="text-sm font-medium">Cumulative line</p>
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={`${slug}-show-cumulative-line`}>
                    Show cumulative line
                  </FieldLabel>
                  <FieldDescription>
                    Long notional below spot and short notional above spot, in
                    USD, on their own fixed-width scale from the right axis.
                    Zero at spot (the latest candle close).
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id={`${slug}-show-cumulative-line`}
                  checked={draft.showCumulativeLine}
                  onCheckedChange={(showCumulativeLine) =>
                    setDraft((current) => ({ ...current, showCumulativeLine }))
                  }
                />
              </Field>
              <ColorOpacityField
                id={`${slug}-cumulative-color`}
                label="Line color"
                color={draft.cumulativeColor}
                opacityPercent={draft.cumulativeOpacityPercent}
                onColorChange={(cumulativeColor) =>
                  setDraft((current) => ({ ...current, cumulativeColor }))
                }
                onOpacityChange={(cumulativeOpacityPercent) =>
                  setDraft((current) => ({ ...current, cumulativeOpacityPercent }))
                }
              />
              <Field orientation="horizontal">
                <FieldContent>
                  <FieldLabel htmlFor={`${slug}-show-symmetric-readout`}>
                    Show symmetric read-out
                  </FieldLabel>
                  <FieldDescription>
                    On hover, pair the level at the same percentage distance on
                    the opposite side and show both cumulative values. The
                    paired level is ticked at the axis while it is in view.
                  </FieldDescription>
                </FieldContent>
                <Switch
                  id={`${slug}-show-symmetric-readout`}
                  checked={draft.showSymmetricReadout}
                  onCheckedChange={(showSymmetricReadout) =>
                    setDraft((current) => ({ ...current, showSymmetricReadout }))
                  }
                />
              </Field>
            </FieldGroup>
          )}

          <Field>
            <FieldLabel htmlFor={`${slug}-max-width`}>
              Max bar width (% of pane)
            </FieldLabel>
            <Input
              id={`${slug}-max-width`}
              type="number"
              min={LIQUIDATION_LEVELS_MIN_WIDTH_PERCENT}
              max={LIQUIDATION_LEVELS_MAX_WIDTH_PERCENT}
              step={LIQUIDATION_LEVELS_WIDTH_STEP_PERCENT}
              value={draft.maxWidthPercent}
              onChange={(event) => {
                const value = Number.parseFloat(event.target.value)
                if (!Number.isFinite(value)) return
                setDraft((current) => ({ ...current, maxWidthPercent: value }))
              }}
              onBlur={sanitize}
              onKeyDown={(event) => {
                if (event.key === 'Enter') sanitize()
              }}
            />
            <FieldDescription>
              Horizontal extent of the largest row. Bars are anchored to the
              candle pane&apos;s right edge and always extend left; the price
              scale, candles and viewport are never changed.
            </FieldDescription>
          </Field>
        </FieldGroup>
      </div>
      <DialogFooter className="shrink-0">
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => {
            save()
            onCancel()
          }}
        >
          Save
        </Button>
      </DialogFooter>
    </>
  )
}

export function PriceLevelsSettingsDialog({
  kind,
  open,
  settings,
  returnFocusId,
  onOpenChange,
  onSave,
}: PriceLevelsSettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={CHART_SETTINGS_DIALOG_CONTENT_CLASS}
        overlayClassName={CHART_SETTINGS_DIALOG_OVERLAY_CLASS}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          document.getElementById(returnFocusId)?.focus()
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>{PRICE_LEVEL_KIND_LABEL[kind]} settings</DialogTitle>
          <DialogDescription>
            {PRICE_LEVEL_KIND_DESCRIPTION[kind]}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <PriceLevelsSettingsDialogBody
            key={kind}
            kind={kind}
            settings={settings}
            onCancel={() => onOpenChange(false)}
            onApply={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
