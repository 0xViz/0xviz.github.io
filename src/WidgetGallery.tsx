import { useId, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { WidgetPreview } from '@/WidgetPreview'
import { WIDGET_REGISTRY } from '@/widgets/registry'
import type { WidgetCategory, WidgetDefinition } from '@/widgets/registry/types'

const GROUPS: readonly { category: WidgetCategory; label: string }[] = [
  { category: 'charts', label: 'Charts' },
  { category: 'btc-15m', label: 'BTC 15m' },
  { category: 'general', label: 'General' },
]

function findWidgets(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const widgets: readonly WidgetDefinition[] = WIDGET_REGISTRY
  return GROUPS.map(({ category, label }) => ({
    label,
    widgets: widgets.filter((widget) => {
      if (widget.bare || (widget.category ?? 'general') !== category) return false
      const text = `${widget.title} ${widget.description} ${label}`.toLowerCase()
      return words.every((word) => text.includes(word))
    }),
  })).filter((group) => group.widgets.length > 0)
}

/** The card above or below: the closest one in the next row. */
function cardInNextRow(cards: HTMLElement[], from: number, direction: 1 | -1): number {
  const current = cards[from].getBoundingClientRect()
  let best = from
  let bestDistance = Infinity
  cards.forEach((card, index) => {
    const rect = card.getBoundingClientRect()
    const down = (rect.top - current.top) * direction
    if (down < 1) return
    const distance = down * 10 + Math.abs(rect.left - current.left)
    if (distance < bestDistance) {
      best = index
      bestDistance = distance
    }
  })
  return best
}

/** Every widget as a small drawing. The search field keeps the focus; the arrow keys choose a card. */
export function WidgetGallery({
  onPick,
}: {
  onPick: (widgetId: string, keepOpen: boolean) => void
}): ReactElement {
  const id = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const groups = findWidgets(query)
  const shown = groups.flatMap((group) => group.widgets)

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (shown.length === 0 || event.nativeEvent.isComposing) return
    if (event.key === 'Enter') {
      event.preventDefault()
      onPick(shown[active].id, event.shiftKey)
      return
    }
    const cards = [...(listRef.current?.querySelectorAll<HTMLElement>('[role=option]') ?? [])]
    let next: number
    if (event.key === 'ArrowDown') next = cardInNextRow(cards, active, 1)
    else if (event.key === 'ArrowUp') next = cardInNextRow(cards, active, -1)
    // With text in the field these keys move its cursor.
    else if (event.key === 'ArrowRight' && !query) next = Math.min(active + 1, shown.length - 1)
    else if (event.key === 'ArrowLeft' && !query) next = Math.max(active - 1, 0)
    else return
    event.preventDefault()
    setActive(next)
    cards[next]?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="@container flex min-h-0 flex-1 flex-col">
      <div className="p-3 pb-0">
        <Input
          role="combobox"
          aria-label="Search widgets"
          aria-expanded
          aria-controls={`${id}-list`}
          aria-activedescendant={shown[active] && `${id}-${shown[active].id}`}
          autoComplete="off"
          placeholder="Search…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={handleKeyDown}
        />
      </div>
      <div
        ref={listRef}
        id={`${id}-list`}
        role="listbox"
        aria-label="Widgets"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3"
      >
        {groups.map((group) => (
          <div key={group.label} role="group" aria-label={group.label} className="flex flex-col gap-1.5">
            <div aria-hidden className="text-muted-foreground">
              {group.label}
            </div>
            <div className="grid grid-cols-1 gap-0.5 @xs:grid-cols-2 @xs:gap-2 @md:grid-cols-3 @xl:grid-cols-4">
              {group.widgets.map((widget) => {
                const index = shown.indexOf(widget)
                return (
                  <div
                    key={widget.id}
                    id={`${id}-${widget.id}`}
                    role="option"
                    aria-selected={index === active}
                    aria-label={widget.title}
                    className={cn(
                      'cursor-pointer rounded-md px-2 py-1.5 ring-foreground/10 ring-inset @xs:p-2.5 @xs:ring-2',
                      index === active && 'bg-accent text-accent-foreground @xs:ring-ring',
                    )}
                    onPointerMove={() => setActive(index)}
                    // The focus stays in the search field.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => onPick(widget.id, event.shiftKey)}
                  >
                    <WidgetPreview widgetId={widget.id} className="mb-2 hidden w-full @xs:block" />
                    <div className="font-medium">{widget.title}</div>
                    <div className="hidden text-[11px] leading-snug text-muted-foreground @xs:line-clamp-2">
                      {widget.description}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
        {shown.length === 0 && <div className="py-6 text-center text-muted-foreground">No widget found</div>}
      </div>
      <div className="hidden border-t border-foreground/10 px-3 py-2 text-[11px] text-muted-foreground @xs:block">
        Shift + click keeps this open
      </div>
    </div>
  )
}
