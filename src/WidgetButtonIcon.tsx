import type { ReactElement } from 'react'

const TILE = 'fill-current transition-transform duration-300 ease-out motion-reduce:transition-none'
const PLUS =
  'origin-center stroke-current transition-transform duration-300 ease-out [transform-box:fill-box] motion-reduce:transition-none'

/**
 * Three small widgets and a plus in the free place. The widgets make room while the pointer is on
 * the button (`group/widget-button`), and the plus turns into a cross while the gallery is open.
 */
export function WidgetButtonIcon(): ReactElement {
  return (
    <svg viewBox="0 0 44 44" aria-hidden className="size-11 overflow-visible">
      <g className={`${TILE} group-hover/widget-button:-translate-0.5 group-data-[state=open]/widget-button:-translate-0.5`}>
        <rect x={3} y={3} width={17} height={17} rx={3.5} />
        <path
          d="M8 8V15M11.5 6.5V13M15 9V16.5"
          strokeWidth={2}
          strokeLinecap="round"
          className="stroke-(--widget-button-face)"
        />
      </g>
      <g className={`${TILE} group-hover/widget-button:translate-x-0.5 group-hover/widget-button:-translate-y-0.5 group-data-[state=open]/widget-button:translate-x-0.5 group-data-[state=open]/widget-button:-translate-y-0.5`}>
        <rect x={24} y={3} width={17} height={17} rx={3.5} />
        <path
          d="M27.5 14.5 31 10.5 33.5 12.5 37.5 8"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="fill-none stroke-(--widget-button-face)"
        />
      </g>
      <g className={`${TILE} group-hover/widget-button:-translate-x-0.5 group-hover/widget-button:translate-y-0.5 group-data-[state=open]/widget-button:-translate-x-0.5 group-data-[state=open]/widget-button:translate-y-0.5`}>
        <rect x={3} y={24} width={17} height={17} rx={3.5} />
        <path
          d="M7 29.5H16M7 35.5H12.5"
          strokeWidth={2}
          strokeLinecap="round"
          className="stroke-(--widget-button-face)"
        />
      </g>
      <path
        d="M32.5 25.5V39.5M25.5 32.5H39.5"
        strokeWidth={3.5}
        strokeLinecap="round"
        className={`${PLUS} group-hover/widget-button:rotate-90 group-data-[state=open]/widget-button:rotate-135`}
      />
    </svg>
  )
}
