import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/** Who the market data comes from, opened from the About menu. The README has the same text. */
export function DataSourcesDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Data sources</DialogTitle>
          <DialogDescription>Where the market data comes from</DialogDescription>
        </DialogHeader>
        <p>
          Market data comes from Binance, Hyperliquid, Lighter, Polymarket and MarketLens. Outfox and
          Outcome markets are read through Hyperliquid.
        </p>
        <p>
          0xViz is an independent project and is not affiliated with or endorsed by any of them. Data
          can be late, incomplete or wrong. Nothing here is financial advice.
        </p>
      </DialogContent>
    </Dialog>
  )
}
