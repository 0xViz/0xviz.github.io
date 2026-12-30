import type { ReactElement, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const CANDLES = [
  [30, 14], [26, 12], [29, 9], [22, 13], [16, 12], [19, 10], [12, 14], [15, 9], [8, 12], [11, 10],
] as const

/** Drawings of 120 × 56, in theme colors. The numbers are examples, never live. */
const PREVIEWS: Record<string, ReactNode> = {
  'btc-perpetual-chart': CANDLES.map(([y, height], index) => (
    <g key={index} className={index % 3 === 2 ? 'fill-down' : 'fill-up'}>
      <rect x={8.5 + index * 11} y={y - 4} width={1} height={height + 8} />
      <rect x={6 + index * 11} y={y} width={6} height={height} rx={1} />
    </g>
  )),
  'binary-wide-15m': (
    <>
      <path d="M4 30H116M88 6V50" strokeDasharray="3 3" className="fill-none stroke-muted-foreground" />
      <path d="M4 38 16 34 26 40 38 28 48 32 60 18" strokeWidth={1.5} className="fill-none stroke-up" />
      <circle cx={60} cy={18} r={3} className="fill-up" />
    </>
  ),
  'binary-zoom-15m': (
    <>
      <path d="M4 32H104" strokeDasharray="3 3" className="fill-none stroke-muted-foreground" />
      <path d="M4 42 18 36 30 44 44 28 56 32 70 18" strokeWidth={1.5} className="fill-none stroke-up" />
      <circle cx={70} cy={18} r={3} className="fill-up" />
      <path d="M104 10V18M104 32V44M98 18H110V32H98Z" strokeWidth={1.5} className="fill-none stroke-up" />
    </>
  ),
  'binary-heat-15m': (
    <>
      <path d="M4 32H76" strokeDasharray="3 3" className="fill-none stroke-muted-foreground" />
      <path d="M4 42 16 36 26 44 38 28 48 32 60 24" strokeWidth={1.5} className="fill-none stroke-up" />
      <circle cx={60} cy={24} r={3} className="fill-up" />
      {[[6, 0.8], [11, 0.3], [16, 0.5], [34, 0.4], [39, 0.9], [44, 0.3]].map(([y, opacity]) => (
        <g key={y} opacity={opacity}>
          <rect x={78} y={y} width={18} height={4} className={y < 24 ? 'fill-up' : 'fill-down'} />
          <path d={`M99 ${y + 2}H117`} strokeWidth={4} strokeDasharray="2 1.5" className={y < 24 ? 'stroke-down' : 'stroke-up'} />
        </g>
      ))}
    </>
  ),
  'polymarket-odds-card': (
    <g textAnchor="middle" fontWeight={500}>
      <text x={30} y={31} fontSize={18} className="fill-up">62¢</text>
      <text x={90} y={31} fontSize={18} className="fill-down">38¢</text>
      <text x={30} y={45} fontSize={9}>Up</text>
      <text x={90} y={45} fontSize={9}>Down</text>
    </g>
  ),
  'btc-15m-watchlist': [38, 34, 30, 26].map((width, index) => (
    <g key={index}>
      <rect x={6} y={8 + index * 12} width={width} height={4} rx={1} className="fill-muted-foreground/60" />
      <rect x={60} y={8 + index * 12} width={18} height={4} rx={1} className="fill-up" />
      <rect x={94} y={8 + index * 12} width={18} height={4} rx={1} className="fill-down" />
    </g>
  )),
  'btc-15m-cheapest-pair': (
    <g textAnchor="middle" fontWeight={500}>
      <text x={60} y={28} fontSize={18}>61 + 38</text>
      <text x={60} y={46} fontSize={12} className="fill-up">= 99¢</text>
    </g>
  ),
  'btc-15m-up-down': [68, 58, 74, 49].map((width, index) => (
    <g key={index}>
      <rect x={6} y={6 + index * 12} width={width} height={8} rx={1} className="fill-up" />
      <rect x={8 + width} y={6 + index * 12} width={106 - width} height={8} rx={1} className="fill-down" />
    </g>
  )),
  'btc-15m-orderbook': [80, 52, 30, 38, 64, 92].map((width, index) => {
    const y = index < 3 ? 4 + index * 8 : 9 + index * 8
    return (
      <g key={index}>
        <rect x={6} y={y} width={12} height={4} rx={1} className={index < 3 ? 'fill-down' : 'fill-up'} />
        <rect x={114 - width} y={y - 1} width={width} height={6} rx={1} fillOpacity={0.35} className={index < 3 ? 'fill-down' : 'fill-up'} />
      </g>
    )
  }),
  'countdown-15m': (
    <>
      <rect width={120} height={56} rx={4} className="fill-poster" />
      <text x={60} y={41} fontSize={36} fontWeight={900} textAnchor="middle" letterSpacing={-1.4} className="fill-poster-ink">
        7:42
      </text>
    </>
  ),
  notes: (
    <>
      <rect x={6} y={8} width={46} height={6} rx={1} />
      {[100, 86, 60].map((width, index) => (
        <rect key={width} x={6} y={23 + index * 10} width={width} height={3} rx={1} className="fill-muted-foreground/60" />
      ))}
    </>
  ),
  'market-times': ['New York', 'London', 'Tokyo'].map((city, index) => (
    <g key={city}>
      <circle cx={10} cy={12 + index * 16} r={3} className={index === 1 ? 'fill-up' : 'fill-muted-foreground/60'} />
      <text x={20} y={15 + index * 16} fontSize={9} fontWeight={500}>{city}</text>
      <rect x={84} y={10 + index * 16} width={28} height={4} rx={1} className="fill-muted-foreground/60" />
    </g>
  )),
  'stat-card': (
    <>
      <text x={6} y={24} fontSize={18} fontWeight={500}>98,420</text>
      <text x={114} y={22} fontSize={9} fontWeight={500} textAnchor="end" className="fill-up">+1.8%</text>
      <path d="M6 46 24 42 40 45 58 37 76 40 94 32 114 34" strokeWidth={1.5} className="fill-none stroke-up" />
    </>
  ),
}

/** Small drawing of a widget; one without a drawing of its own shows an empty panel. */
export function WidgetPreview({
  widgetId,
  className,
}: {
  widgetId: string
  className?: string
}): ReactElement {
  return (
    <svg viewBox="0 0 120 56" aria-hidden className={cn('fill-foreground', className)}>
      {PREVIEWS[widgetId] ?? (
        <path d="M7 5H113V51H7ZM7 17H113" className="fill-none stroke-muted-foreground" />
      )}
    </svg>
  )
}
