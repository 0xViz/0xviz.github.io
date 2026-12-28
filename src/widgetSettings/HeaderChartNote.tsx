import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { StickyNoteIcon } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { cn } from '@/lib/utils'
import { CHART_NOTE_MIN_SIZE, chartNoteStore } from '@/market/chartNote'
import { HeaderIconTooltip } from '@/widgetSettings/HeaderIconTooltip'
import { HEADER_ICON_TRIGGER_CLASS } from '@/widgetSettings/HeaderSelect'

/** Long enough that a pointer passing over the icon does not flash the note. */
const PREVIEW_DELAY_MS = 200

/**
 * Small note pad of one BTC Perp panel. Hovering the icon shows the note read-only, a click
 * opens it for editing. Text saves as it is typed, the size when the pad closes.
 */
export function HeaderChartNote({ panelId }: { panelId: string }) {
  const note = usePanelSetting(chartNoteStore, panelId)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasText = note.text.trim() !== ''
  const [mode, setMode] = useState<'closed' | 'preview' | 'edit'>('closed')
  const previewTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  /** A preview never took the focus, so closing it must not move the focus either. */
  const editedRef = useRef(false)

  useEffect(() => () => clearTimeout(previewTimerRef.current), [])

  const startPreview = (event: PointerEvent) => {
    if (!hasText || event.pointerType !== 'mouse' || event.buttons !== 0) return
    clearTimeout(previewTimerRef.current)
    previewTimerRef.current = setTimeout(() => {
      setMode((current) => (current === 'closed' ? 'preview' : current))
    }, PREVIEW_DELAY_MS)
  }
  const stopPreview = () => {
    clearTimeout(previewTimerRef.current)
    setMode((current) => (current === 'preview' ? 'closed' : current))
  }
  const focusPad = () => {
    const textarea = textareaRef.current
    textarea?.focus()
    textarea?.setSelectionRange(textarea.value.length, textarea.value.length)
  }

  const saveSize = () => {
    const textarea = textareaRef.current
    if (!textarea) return
    // The browser's resize handle writes the dragged size to the inline style.
    const width = Number.parseFloat(textarea.style.width)
    const height = Number.parseFloat(textarea.style.height)
    if (width === note.width && height === note.height) return
    chartNoteStore.set(panelId, { ...note, width, height })
  }

  return (
    <Popover
      open={mode !== 'closed'}
      onOpenChange={(open) => {
        clearTimeout(previewTimerRef.current)
        if (open) {
          editedRef.current = true
          setMode('edit')
          return
        }
        if (mode === 'edit') saveSize()
        setMode('closed')
      }}
    >
      <HeaderIconTooltip label={hasText ? null : 'Chart note'}>
        <PopoverTrigger
          aria-label={hasText ? 'Chart note (has text)' : 'Chart note'}
          className={cn(HEADER_ICON_TRIGGER_CLASS, 'relative')}
          onPointerEnter={startPreview}
          onPointerLeave={stopPreview}
          onClick={(event) => {
            clearTimeout(previewTimerRef.current)
            if (mode !== 'preview') return
            // The shown preview becomes the editor instead of toggling closed.
            event.preventDefault()
            editedRef.current = true
            setMode('edit')
            focusPad()
          }}
        >
          <StickyNoteIcon className="size-3.5" />
          {hasText && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 size-1 rounded-full bg-foreground"
            />
          )}
        </PopoverTrigger>
      </HeaderIconTooltip>
      <PopoverContent
        align="start"
        aria-label="Chart note"
        className={cn('w-auto p-0', mode !== 'edit' && 'pointer-events-none')}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (mode === 'edit') focusPad()
        }}
        onCloseAutoFocus={(event) => {
          if (!editedRef.current) event.preventDefault()
          editedRef.current = false
        }}
      >
        <Textarea
          ref={textareaRef}
          aria-label="Chart note"
          placeholder="Note…"
          readOnly={mode !== 'edit'}
          value={note.text}
          onChange={(event) => chartNoteStore.set(panelId, { ...note, text: event.target.value })}
          className={cn(
            'field-sizing-fixed max-h-(--radix-popover-content-available-height) max-w-(--radix-popover-content-available-width) border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent',
            mode === 'edit' ? 'resize' : 'resize-none',
          )}
          style={{
            width: note.width,
            height: note.height,
            minWidth: CHART_NOTE_MIN_SIZE.width,
            minHeight: CHART_NOTE_MIN_SIZE.height,
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
