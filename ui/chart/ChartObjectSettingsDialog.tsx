import { ArrowDownIcon, ArrowUpIcon, Trash2Icon } from 'lucide-react'
import { useRef } from 'react'
import type { IndicatorParameterDefinition } from '../../contracts/index.ts'
import { Button } from '../primitives/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../primitives/dialog'
import { Input } from '../primitives/input'
import { Label } from '../primitives/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../primitives/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../primitives/tooltip'
import type { LayerSurfaceItem } from './ChartAnalysisUi'

const STATUS_DOT: Readonly<Record<string, string>> = { live: 'bg-up', loading: 'bg-chart-2', error: 'bg-down', malformed: 'bg-down', unavailable: 'bg-chart-2', idle: 'bg-muted-foreground' }
const SECTION_CLASS = 'flex flex-col gap-1.5 rounded-md border border-border p-2'
const SECTION_TITLE_CLASS = 'text-xs font-semibold uppercase tracking-wide text-muted-foreground'
const ROW_CLASS = 'flex items-center justify-between gap-2'

function ChartObjectSettingField({ item, parameter, value, onChange }: { readonly item: LayerSurfaceItem; readonly parameter: IndicatorParameterDefinition; readonly value: string | number | boolean | undefined; readonly onChange: (key: string, next: string | number | boolean) => void }) {
  const current = value ?? parameter.defaultValue, inputId = `chart-object-setting-${item.id}-${parameter.key}`
  if (parameter.type === 'number') return (
    <label className={ROW_CLASS} htmlFor={inputId}>
      <span>{parameter.label}</span>
      <Input id={inputId} type="number" data-chart-object-setting={parameter.key} aria-label={`${item.label} ${parameter.label}`} value={typeof current === 'number' ? String(current) : ''} min={parameter.min} max={parameter.max} step="any" className="h-6 w-24 text-xs" onChange={(event) => { const parsed = Number(event.target.value); if (event.target.value !== '' && Number.isFinite(parsed)) onChange(parameter.key, parsed) }} />
    </label>
  )
  if (parameter.type === 'boolean') return (
    <label className={ROW_CLASS} htmlFor={inputId}>
      <span>{parameter.label}</span>
      <input id={inputId} type="checkbox" data-chart-object-setting={parameter.key} aria-label={`${item.label} ${parameter.label}`} checked={Boolean(current)} className="size-3.5 accent-primary" onChange={(event) => onChange(parameter.key, event.target.checked)} />
    </label>
  )
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={inputId}>{parameter.label}</Label>
      <Select value={String(current)} onValueChange={(next) => onChange(parameter.key, next)}>
        <SelectTrigger id={inputId} size="sm" data-chart-object-setting={parameter.key} aria-label={`${item.label} ${parameter.label}`} className="w-full"><SelectValue>{parameter.options.find((option) => option === String(current)) ?? String(current)}</SelectValue></SelectTrigger>
        <SelectContent position="popper" align="start" sideOffset={4} className="z-[200] max-h-48">{parameter.options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  )
}

export interface ChartObjectSettingsFieldsProps {
  readonly item: LayerSurfaceItem
  readonly onToggle: (id: string, visible: boolean) => void
  readonly onMove: (id: string, direction: 'up' | 'down') => void
  readonly onRemove: (id: string) => void
  readonly onSetting?: (id: string, key: string, value: string | number | boolean) => void
}
/** 0xDeck per-object settings surface: visibility, parameters, source, pane order, status and removal. */
export function ChartObjectSettingsFields({ item, onToggle, onMove, onRemove, onSetting }: ChartObjectSettingsFieldsProps) {
  const sourceSelect = item.sourceSelect, parameters = item.parameters ?? []
  const sourceLabel = sourceSelect?.options.find((option) => option.value === sourceSelect.value)?.label ?? sourceSelect?.value ?? ''
  const placement = item.placement === 'overlay' ? 'Overlay' : item.paneOrder === undefined ? 'Pane' : `Pane ${item.paneOrder}`
  return (
    <TooltipProvider delayDuration={0}>
      <section aria-label={`${item.label} settings`} data-chart-object-settings-fields="" data-chart-object-id={item.id} className="flex flex-col gap-3">
        <div data-chart-object-visibility="" className={`${SECTION_CLASS} flex-row items-center justify-between`}>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" data-chart-object-visible="" aria-label={`Show ${item.label}`} checked={item.visible} className="size-3.5 accent-primary" onChange={(event) => onToggle(item.id, event.target.checked)} />
            <span>Visible</span>
          </label>
          <span data-chart-object-placement={item.placement} className="shrink-0 rounded-md bg-muted px-1.5 text-muted-foreground">{placement}</span>
        </div>
        {parameters.length > 0 && item.settings && onSetting && (
          <div data-chart-object-parameters="" className={SECTION_CLASS}>
            <span className={SECTION_TITLE_CLASS}>Parameters</span>
            {parameters.map((parameter) => <ChartObjectSettingField key={parameter.key} item={item} parameter={parameter} value={item.settings?.[parameter.key]} onChange={(key, next) => onSetting(item.id, key, next)} />)}
          </div>
        )}
        {(sourceSelect || item.source) && (
          <div data-chart-object-source-section="" className={SECTION_CLASS}>
            {sourceSelect && (<>
              <Label htmlFor={`chart-object-source-${item.id}`}>{sourceSelect.label ?? 'Source'}</Label>
              <Select value={sourceSelect.value} disabled={sourceSelect.disabled} onValueChange={sourceSelect.onChange}>
                <SelectTrigger id={`chart-object-source-${item.id}`} size="sm" data-chart-object-source-select="" aria-label={sourceSelect.label ?? `${item.label} source`} className="w-full"><SelectValue placeholder="Select source">{sourceLabel}</SelectValue></SelectTrigger>
                <SelectContent position="popper" align="start" sideOffset={4} className="z-[200] max-h-48">{sourceSelect.options.map((option) => <SelectItem key={option.value} value={option.value} disabled={option.disabled}>{option.label}</SelectItem>)}</SelectContent>
              </Select>
            </>)}
            {item.source && <p data-chart-object-source="" title={item.source} className="truncate text-muted-foreground">{item.source}</p>}
          </div>
        )}
        <div data-chart-object-status-section="" className={SECTION_CLASS}>
          <div className={ROW_CLASS}>
            <span className={SECTION_TITLE_CLASS}>Status</span>
            <span data-chart-object-status={item.status ?? 'empty'} title={item.statusMessage} className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
              <span aria-hidden="true" className={`inline-block size-1.5 rounded-full ${STATUS_DOT[item.status ?? ''] ?? 'bg-muted-foreground'}`} />{item.statusLabel ?? 'Not available'}
            </span>
          </div>
          {item.statusMessage && <p data-chart-object-status-message="" title={item.statusMessage} className="break-words text-muted-foreground">{item.statusMessage}</p>}
          {item.statusDetail && <p data-chart-object-status-detail="" title={item.statusDetail} className="break-words text-muted-foreground">{item.statusDetail}</p>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {item.placement === 'pane' ? (
            <div data-chart-object-pane-order="" className="flex items-center gap-1">
              <Tooltip><TooltipTrigger asChild><Button type="button" variant="outline" size="sm" data-chart-object-move="up" aria-label={`Move ${item.label} up`} onClick={() => onMove(item.id, 'up')}><ArrowUpIcon aria-hidden="true" />Up</Button></TooltipTrigger><TooltipContent>Move pane up</TooltipContent></Tooltip>
              <Tooltip><TooltipTrigger asChild><Button type="button" variant="outline" size="sm" data-chart-object-move="down" aria-label={`Move ${item.label} down`} onClick={() => onMove(item.id, 'down')}><ArrowDownIcon aria-hidden="true" />Down</Button></TooltipTrigger><TooltipContent>Move pane down</TooltipContent></Tooltip>
            </div>
          ) : <span />}
          <Button type="button" variant="destructive" size="sm" data-chart-object-remove="" aria-label={`Remove ${item.label}`} onClick={() => onRemove(item.id)}><Trash2Icon aria-hidden="true" />Remove</Button>
        </div>
      </section>
    </TooltipProvider>
  )
}

export interface ChartObjectSettingsDialogProps extends Omit<ChartObjectSettingsFieldsProps, 'item'> {
  readonly item?: LayerSurfaceItem
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly returnFocusId?: string
}
/** 0xDeck centered per-object settings dialog with viewport-bounded scrolling, close button, Escape and focus return. */
export function ChartObjectSettingsDialog({ item, open, onOpenChange, returnFocusId, onToggle, onMove, onRemove, onSetting }: ChartObjectSettingsDialogProps) {
  const lastItem = useRef(item)
  if (item) lastItem.current = item
  const shown = item ?? lastItem.current
  if (!shown) return null
  const description = shown.kind === 'layer' ? 'Layer settings and status.' : shown.kind === 'indicator' ? 'Indicator settings and status.' : 'Chart object settings and status.'
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-chart-object-settings-dialog=""
        data-chart-object-id={shown.id}
        overlayClassName="bg-black/20 supports-backdrop-filter:backdrop-blur-none"
        className="flex max-h-[calc(100dvh-2rem)] flex-col gap-3 overflow-hidden sm:max-w-md"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (returnFocusId) document.getElementById(returnFocusId)?.focus()
        }}
      >
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle>{shown.label}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div data-chart-object-settings-body="" className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain pr-1">
          <ChartObjectSettingsFields item={shown} onToggle={onToggle} onMove={onMove} onRemove={onRemove} onSetting={onSetting} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
