import { usePolymarketOdds } from '@/hooks/useBtc15mOdds'
import { formatOdds } from '@/lib/polymarketRound'
import { cn } from '@/lib/utils'

/**
 * Price of Yes, which is Up, in the 15-minute BTC market that is open now on Polymarket. It hangs
 * below the badge at the live price and moves with it.
 */
export function BinaryYesPrice({ start }: { /** Start of the round being traded. */ start: number }) {
  const { start: marketStart, up, live, problem } = usePolymarketOdds()
  // Around the end of a round the market can still be the one before.
  const price = up === null || marketStart !== start ? null : formatOdds(up).up
  return (
    <span
      data-yes-price
      title={
        problem === 'missing'
          ? 'Polymarket has no open market for this round'
          : 'Price of Yes (Up) on Polymarket for this round'
      }
      className={cn(
        'absolute inset-x-0 top-full mt-0.5 flex justify-center gap-1 text-[11px]/3 whitespace-nowrap tabular-nums [-webkit-text-stroke:3px_var(--card)] [paint-order:stroke_fill] @lg:mt-1 @lg:text-sm/4',
        !live && 'opacity-50',
      )}
    >
      <span className="text-muted-foreground">Yes</span>
      <span className="font-semibold text-foreground">{price ?? '–'}</span>
    </span>
  )
}
