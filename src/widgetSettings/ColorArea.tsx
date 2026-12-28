import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Slider } from '@/components/ui/slider'
import { hexToHsv, hsvToHex, type Hsv } from '@/widgetSettings/hsvColor'

type ColorAreaProps = {
  label: string
  /** Normalized `#RRGGBB`. */
  color: string
  onColorChange: (color: string) => void
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** Any tone by mouse: saturation and brightness in the square, hue on the strip below. */
export function ColorArea({ label, color, onColorChange }: ColorAreaProps) {
  const [picked, setPicked] = useState<Hsv>(() => hexToHsv(color))
  // Black and grays lose their hue in the hex, so the picked position wins while it still matches.
  const hsv = hsvToHex(picked) === color ? picked : hexToHsv(color)

  const pick = (next: Hsv) => {
    setPicked(next)
    const hex = hsvToHex(next)
    if (hex !== color) onColorChange(hex)
  }

  const pickAtPointer = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    pick({
      ...hsv,
      s: clamp((event.clientX - box.left) / box.width),
      v: clamp(1 - (event.clientY - box.top) / box.height),
    })
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = event.shiftKey ? 0.1 : 0.01
    const move = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    }[event.key]
    if (!move) return
    event.preventDefault()
    pick({ ...hsv, s: clamp(hsv.s + move[0]), v: clamp(hsv.v + move[1]) })
  }

  return (
    <div className="flex flex-col gap-2.5">
      <div
        role="slider"
        tabIndex={0}
        aria-label={`${label} tone`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        className="relative h-32 cursor-crosshair touch-none rounded-[4px] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring"
        style={{
          backgroundImage: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
        }}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          pickAtPointer(event)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) pickAtPointer(event)
        }}
        onKeyDown={handleKeyDown}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute size-3 -translate-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_#000]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: color }}
        />
      </div>
      <Slider
        aria-label={`${label} hue`}
        min={0}
        max={359}
        step={1}
        value={[Math.min(359, Math.round(hsv.h))]}
        onValueChange={([h]) => pick({ ...hsv, h })}
        className="[&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-track]]:h-2 [&_[data-slot=slider-track]]:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
      />
    </div>
  )
}
