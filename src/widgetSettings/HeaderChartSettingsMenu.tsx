import { useRef, useState } from 'react'
import { SettingsIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { usePanelSetting } from '@/hooks/usePanelSetting'
import { cn } from '@/lib/utils'
import { candleColorsStore } from '@/market/candleColors'
import { positionWalletShortLabel, positionWalletStore } from '@/market/positionWallet'
import { CandleColorsDialog } from '@/widgetSettings/CandleColorsDialog'
import { HEADER_CONTROL_TRIGGER_CLASS } from '@/widgetSettings/HeaderSelect'
import { PositionWalletDialog } from '@/widgetSettings/PositionWalletDialog'

/** Settings of one BTC Perp panel that are neither an indicator nor a tool. */
export function HeaderChartSettingsMenu({
  panelId,
  onClone,
}: {
  panelId: string
  onClone: (panelId: string) => void
}) {
  const candleColors = usePanelSetting(candleColorsStore, panelId)
  const wallet = usePanelSetting(positionWalletStore, panelId)
  const [dialog, setDialog] = useState<'candle-colors' | 'wallet' | null>(null)
  /** The dialog takes focus from the closing menu and returns it to the trigger. */
  const openingDialogRef = useRef(false)
  /** Cloning waits for the menu to close: returning focus would stop the scroll to the clone. */
  const cloningRef = useRef(false)
  const triggerId = `${panelId}-chart-settings`

  const openDialog = (next: 'candle-colors' | 'wallet') => {
    openingDialogRef.current = true
    setDialog(next)
  }
  const handleOpenChange = (open: boolean) => {
    if (!open) setDialog(null)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          id={triggerId}
          aria-label="Chart settings"
          title="Chart settings"
          className={cn(
            HEADER_CONTROL_TRIGGER_CLASS,
            'flex w-6 items-center justify-center px-0 outline-none transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30',
          )}
        >
          <SettingsIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          className="w-auto min-w-40"
          onCloseAutoFocus={(event) => {
            if (openingDialogRef.current) event.preventDefault()
            openingDialogRef.current = false
            if (cloningRef.current) {
              cloningRef.current = false
              event.preventDefault()
              document.getElementById(triggerId)?.focus({ preventScroll: true })
              onClone(panelId)
            }
          }}
        >
          <DropdownMenuItem onSelect={() => openDialog('candle-colors')}>
            Candle colors
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => openDialog('wallet')}>
            <span>Wallet</span>
            <span className="ml-auto whitespace-nowrap pl-4 text-muted-foreground">
              {positionWalletShortLabel(wallet)}
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              cloningRef.current = true
            }}
          >
            Clone chart
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CandleColorsDialog
        open={dialog === 'candle-colors'}
        savedColors={candleColors}
        returnFocusId={triggerId}
        onOpenChange={handleOpenChange}
        onSave={(colors) => candleColorsStore.set(panelId, colors)}
      />
      <PositionWalletDialog
        open={dialog === 'wallet'}
        selection={wallet}
        returnFocusId={triggerId}
        onOpenChange={handleOpenChange}
        onSave={(selection) => positionWalletStore.set(panelId, selection)}
      />
    </>
  )
}
