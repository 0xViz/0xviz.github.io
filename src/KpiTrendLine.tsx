import { Liveline } from 'liveline'
import { useEffect, useRef, useState } from 'react'
import { useThemeAppearance, useThemeRgb } from '@/hooks/useThemeRgb'
import { KPI_TREND_SECONDS, type TrendPoint } from '@/lib/kpiTrend'

type KpiTrendLineProps = {
  points: TrendPoint[]
  value: number
  falling: boolean
  onHover: (point: TrendPoint | null) => void
}

const PADDING = { top: 6, right: 10, bottom: 8, left: 0 }
const noLabel = () => ''

/** The only file that knows Liveline, so the library can be replaced here. */
export function KpiTrendLine({ points, value, falling, onHover }: KpiTrendLineProps) {
  const container = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const color = useThemeRgb(falling ? '--down' : '--up')
  const theme = useThemeAppearance()

  // Liveline repaints on every frame, also on a screen the user has scrolled away from.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting)
      if (!entry.isIntersecting) onHover(null)
    })
    observer.observe(container.current!)
    return () => observer.disconnect()
  }, [onHover])

  return (
    <div ref={container} className="min-h-0 flex-1" aria-hidden>
      {visible && points.length > 1 && (
        <Liveline
          data={points}
          value={value}
          window={KPI_TREND_SECONDS}
          color={color}
          theme={theme}
          pulse={false}
          lineWidth={1.5}
          grid={false}
          badge={false}
          momentum={false}
          padding={PADDING}
          cursor="default"
          // The card shows the hovered value itself, so the axis and tooltip texts are left out.
          tooltipY={-100}
          formatTime={noLabel}
          onHover={onHover}
        />
      )}
    </div>
  )
}
