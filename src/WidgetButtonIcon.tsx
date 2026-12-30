import type { ReactElement } from 'react'

const MOVE = 'transition-transform duration-300 ease-out motion-reduce:transition-none'

/**
 * Three small widgets and a plus in the free place. The plus turns while the pointer is on the
 * button (`group/widget-button`) and is a cross while the gallery is open.
 */
export function WidgetButtonIcon(): ReactElement {
  return (
    <svg viewBox="0 0 18 18" aria-hidden className="size-[18px]">
      <g className="fill-current opacity-50">
        <rect x={1} y={1} width={7} height={7} rx={1.5} />
        <rect x={10} y={1} width={7} height={7} rx={1.5} />
        <rect x={1} y={10} width={7} height={7} rx={1.5} />
      </g>
      <path
        d="M13.5 10.5V16.5M10.5 13.5H16.5"
        strokeWidth={1.75}
        strokeLinecap="round"
        className={`${MOVE} origin-center stroke-current [transform-box:fill-box] group-hover/widget-button:rotate-90 group-data-[state=open]/widget-button:rotate-135`}
      />
    </svg>
  )
}
