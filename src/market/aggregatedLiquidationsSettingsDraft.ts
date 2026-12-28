/**
 * Draft / diff logic for `AggregatedLiquidationsSettingsDialog`.
 *
 * Same draft + Save contract as the other chart settings dialogs: the dialog
 * edits a local copy, `Save` commits the changed fields through the existing
 * settings callback, and `Cancel` / `X` / `Esc` / outside click discard it
 * without touching storage. Pure functions only.
 */
import {
  DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS,
  isAggregatedLiquidationsPosition,
  isAggregatedLiquidationsThresholdMode,
  isAggregatedLiquidationsThresholdUsd,
  type AggregatedLiquidationsSettings,
} from './aggregatedLiquidationsSettings.ts'

/** `thresholdUsd` is `NaN` while its input is empty. */
export type AggregatedLiquidationsSettingsDraft = AggregatedLiquidationsSettings

export type AggregatedLiquidationsSettingsDraftPatch =
  Partial<AggregatedLiquidationsSettings>

export function aggregatedLiquidationsSettingsDraftFrom(
  settings: AggregatedLiquidationsSettings,
): AggregatedLiquidationsSettingsDraft {
  return { ...settings }
}

/** V1 only ships the Binance source; anything else falls back to the default. */
export function sanitizeAggregatedLiquidationsSettingsDraft(
  initial: AggregatedLiquidationsSettingsDraft,
  draft: AggregatedLiquidationsSettingsDraft,
): AggregatedLiquidationsSettingsDraft {
  return {
    source: draft.source === 'binance' ? draft.source : initial.source,
    position: isAggregatedLiquidationsPosition(draft.position)
      ? draft.position
      : DEFAULT_AGGREGATED_LIQUIDATIONS_SETTINGS.position,
    thresholdMode: isAggregatedLiquidationsThresholdMode(draft.thresholdMode)
      ? draft.thresholdMode
      : initial.thresholdMode,
    thresholdUsd: isAggregatedLiquidationsThresholdUsd(draft.thresholdUsd)
      ? draft.thresholdUsd
      : initial.thresholdUsd,
  }
}

export function aggregatedLiquidationsSettingsDraftPatch(
  initial: AggregatedLiquidationsSettingsDraft,
  draft: AggregatedLiquidationsSettingsDraft,
): AggregatedLiquidationsSettingsDraftPatch {
  const patch: AggregatedLiquidationsSettingsDraftPatch = {}
  if (draft.source !== initial.source) patch.source = draft.source
  if (draft.position !== initial.position) patch.position = draft.position
  if (draft.thresholdMode !== initial.thresholdMode) {
    patch.thresholdMode = draft.thresholdMode
  }
  if (draft.thresholdUsd !== initial.thresholdUsd) patch.thresholdUsd = draft.thresholdUsd
  return patch
}

export function isAggregatedLiquidationsSettingsDraftPatchEmpty(
  patch: AggregatedLiquidationsSettingsDraftPatch,
): boolean {
  return Object.keys(patch).length === 0
}
