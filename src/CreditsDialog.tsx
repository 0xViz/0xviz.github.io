import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/**
 * Attribution notice of the chart library, copied from the NOTICE file of
 * lightweight-charts at the installed version (5.2.0). Its license asks for this
 * notice and a link to https://www.tradingview.com/ on a page users can reach;
 * the on-chart logo stays off (`attributionLogo: false`) by design.
 */
const LIGHTWEIGHT_CHARTS_NOTICE = [
  'TradingView Lightweight Charts™',
  'Copyright (с) 2025 TradingView, Inc. https://www.tradingview.com/',
] as const

const TRADINGVIEW_URL = 'https://www.tradingview.com/'

/** Third-party credits the shipped app must show, opened from the About menu. */
export function CreditsDialog({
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
          <DialogTitle>Credits</DialogTitle>
          <DialogDescription>Third-party work in 0xViz</DialogDescription>
        </DialogHeader>
        <section className="flex flex-col gap-1">
          <h3 className="font-medium text-muted-foreground">Charts</h3>
          <p>
            Perp Chart candles are drawn with{' '}
            <a
              href={TRADINGVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              TradingView
            </a>{' '}
            Lightweight Charts™, under the Apache License 2.0.
          </p>
          <p className="whitespace-pre-line text-muted-foreground">
            {LIGHTWEIGHT_CHARTS_NOTICE.join('\n')}
          </p>
        </section>
      </DialogContent>
    </Dialog>
  )
}
