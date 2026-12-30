import type { ComponentType } from 'react'
import type { LayoutItem } from 'react-grid-layout'
import type { WidgetDataQuerySource } from '@/widgets/data/types'
import type { WidgetSettingsFields } from '@/widgetSettings/types'

export type WidgetGrid = Pick<
  LayoutItem,
  'x' | 'y' | 'w' | 'h' | 'minW' | 'minH' | 'maxW' | 'maxH'
>

export type WidgetDataMetadata =
  | { kind: 'none' }
  | { kind: 'rest'; queries: readonly WidgetDataQuerySource[] }
  | { kind: 'stream'; channel: string }
  | {
      kind: 'query-and-stream'
      queries: readonly WidgetDataQuerySource[]
      channel: string
    }
  | {
      kind: 'query-and-stream'
      queries: readonly WidgetDataQuerySource[]
      channels: readonly string[]
    }

export type WidgetStateScope = 'instance' | 'workspace'

/** Group in the widget gallery. */
export type WidgetCategory = 'charts' | 'btc-15m' | 'general'

export type WidgetInstanceProps = {
  panelId: string
  headerSettings: WidgetSettingsFields
}

export type WidgetDefinition = {
  id: string
  title: string
  description: string
  /**
   * Render the panel header without the static title label. `title` is still
   * used by the Widgets menu and the close-button `aria-label`.
   */
  hideHeaderTitle?: boolean
  /**
   * Render an empty slot in the panel header that the widget body fills through a portal
   * (`panelHeaderSlotId`). Wrap its controls in `.panel-controls`; the rest drags the panel.
   */
  headerSlot?: boolean
  /** Group in the widget gallery; `general` when it is missing. */
  category?: WidgetCategory
  /**
   * Render the body alone, without panel, header or resize edges. The body brings its own
   * `.panel-drag-handle`, stays above the panels and is not offered in the widget gallery.
   */
  bare?: boolean
  component: ComponentType<WidgetInstanceProps>
  /** Place on the first visit and minimum size. */
  grid: WidgetGrid
  /** Size when added from the Widgets menu; the minimum size when it is missing. */
  openSize?: Pick<LayoutItem, 'w' | 'h'>
  headerSettings: WidgetSettingsFields
  stateScope: WidgetStateScope
  data: WidgetDataMetadata
}
