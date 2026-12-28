import { useRef } from 'react'
import { StickyNoteIcon } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Textarea } from '@/components/ui/textarea'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { cn } from '@/lib/utils'
import { CHART_NOTE_MIN_SIZE, chartNoteStore } from '@/market/chartNote'
import { HEADER_CONTROL_TRIGGER_CLASS } from '@/widgetSettings/HeaderSelect'

/** Small note pad of one BTC Perp panel. Text saves as it is typed, the size when it closes. */
export function HeaderChartNote({ panelId }: { panelId: string }) {
  const note = usePanelSetting(chartNoteStore, panelId)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hasText = note.text.trim() !== ''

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
      onOpenChange={(open) => {
        if (!open) saveSize()
      }}
    >
      <PopoverTrigger
        aria-label={hasText ? 'Chart note (has text)' : 'Chart note'}
        title="Chart note"
        className={cn(
          HEADER_CONTROL_TRIGGER_CLASS,
          'relative flex w-6 items-center justify-center px-0 outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30',
        )}
      >
        <StickyNoteIcon className="size-3.5" />
        {hasText && (
          <span
            aria-hidden="true"
            className="absolute top-0.5 right-0.5 size-1 rounded-full bg-foreground"
          />
        )}
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Chart note"
        className="w-auto p-0"
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const textarea = textareaRef.current
          textarea?.focus()
          textarea?.setSelectionRange(textarea.value.length, textarea.value.length)
        }}
      >
        <Textarea
          ref={textareaRef}
          aria-label="Chart note"
          placeholder="Note…"
          value={note.text}
          onChange={(event) => chartNoteStore.set(panelId, { ...note, text: event.target.value })}
          className="field-sizing-fixed max-h-(--radix-popover-content-available-height) max-w-(--radix-popover-content-available-width) resize border-0 bg-transparent focus-visible:ring-0 dark:bg-transparent"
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
