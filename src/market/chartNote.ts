import { createPanelSettingStore } from '../lib/panelSettingStore.ts'

/** Outside the `0xdeck-widget-` prefix on purpose: a cloned chart starts with an empty note. */
export const CHART_NOTE_STORAGE_KEY = '0xdeck-chart-notes'

export type ChartNote = {
  text: string
  /** Size of the note pad in CSS pixels. */
  width: number
  height: number
}

export const CHART_NOTE_DEFAULT_SIZE = { width: 224, height: 128 } as const
export const CHART_NOTE_MIN_SIZE = { width: 144, height: 64 } as const

function sanitizeSize(value: unknown, fallback: number, min: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.round(value))
    : fallback
}

export function sanitizeChartNote(value: unknown): ChartNote {
  const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
  return {
    text: typeof record.text === 'string' ? record.text : '',
    width: sanitizeSize(record.width, CHART_NOTE_DEFAULT_SIZE.width, CHART_NOTE_MIN_SIZE.width),
    height: sanitizeSize(
      record.height,
      CHART_NOTE_DEFAULT_SIZE.height,
      CHART_NOTE_MIN_SIZE.height,
    ),
  }
}

export const chartNoteStore = createPanelSettingStore<ChartNote>({
  storageKey: CHART_NOTE_STORAGE_KEY,
  sanitize: sanitizeChartNote,
})
