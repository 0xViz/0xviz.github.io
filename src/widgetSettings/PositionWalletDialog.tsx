import { useEffect, useEffectEvent, useId, useRef, useState, type FormEvent } from 'react'
import { RotateCcwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { lighterAccountLabel, type LighterAccountSummary } from '@/market/lighterAccount'
import { fetchLighterAccounts, fetchLighterBtcPosition } from '@/market/lighterAccountApi'
import {
  DEFAULT_POSITION_WALLET,
  POSITION_WALLET_EXCHANGES,
  POSITION_WALLET_EXCHANGE_LABELS,
  isExamplePositionWallet,
  positionWalletAddressError,
  type PositionWalletExchange,
  type PositionWalletSelection,
} from '@/market/positionWallet'
import {
  CHART_SETTINGS_DIALOG_BODY_CLASS,
  CHART_SETTINGS_DIALOG_CONTENT_CLASS,
  CHART_SETTINGS_DIALOG_OVERLAY_CLASS,
} from '@/widgetSettings/chartSettingsDialogLayout'

type PositionWalletDraft = {
  exchange: PositionWalletExchange
  address: string
  accountIndex: number | null
}

function draftForSelection(selection: PositionWalletSelection): PositionWalletDraft {
  return {
    exchange: selection.exchange,
    address: selection.address,
    accountIndex: selection.lighterAccountIndex,
  }
}

/**
 * The wallet form of one chart. It is mounted only while its dialog is open, so
 * every opening starts from the saved wallet and closing aborts its requests.
 *
 * A Lighter wallet that owns several accounts must be resolved here, so two
 * accounts' markers can never be mixed or an arbitrary account picked silently.
 * A wallet without a Lighter account, and an account without an open BTC
 * position, are reported here even while Position Markers are switched off.
 */
function PositionWalletForm({
  selection,
  onCancel,
  onSubmit,
}: {
  selection: PositionWalletSelection
  onCancel: () => void
  onSubmit: (selection: PositionWalletSelection) => void
}) {
  const [draft, setDraft] = useState<PositionWalletDraft>(() => draftForSelection(selection))
  const [accounts, setAccounts] = useState<LighterAccountSummary[]>([])
  /** Address the current `accounts` list belongs to; a different address must re-discover. */
  const [accountsAddress, setAccountsAddress] = useState<string | null>(null)
  const [emptyWalletAddress, setEmptyWalletAddress] = useState<string | null>(null)
  const [positionAccountIndex, setPositionAccountIndex] = useState<number | null>(null)
  const [hasBtcPosition, setHasBtcPosition] = useState<boolean | null>(null)
  const [positionError, setPositionError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const requestRef = useRef<AbortController | null>(null)
  /**
   * Identity of the newest BTC-position check. A slow response for a previous
   * account/address/exchange must never paint its result on the current one.
   */
  const positionRequestRef = useRef<{ controller: AbortController; key: string } | null>(null)
  const exchangeId = useId()
  const addressId = useId()
  const accountId = useId()

  const resetDiscovery = () => {
    requestRef.current?.abort()
    requestRef.current = null
    positionRequestRef.current?.controller.abort()
    positionRequestRef.current = null
    setBusy(false)
    setAccounts([])
    setAccountsAddress(null)
    setEmptyWalletAddress(null)
    setPositionAccountIndex(null)
    setHasBtcPosition(null)
    setPositionError(null)
    setError(null)
    setInfo(null)
  }

  const handleExchangeChange = (value: string) => {
    const exchange: PositionWalletExchange = value === 'lighter' ? 'lighter' : 'hyperliquid'
    resetDiscovery()
    setDraft((current) => ({ ...current, exchange, accountIndex: null }))
  }

  const handleAccountChange = (value: string) => {
    const index = Number(value)
    if (!Number.isSafeInteger(index)) return
    setDraft((current) => ({ ...current, accountIndex: index }))
    setInfo(null)
    void loadBtcPosition(index)
  }

  const handleAddressChange = (address: string) => {
    // The previous wallet's account list and account index are not evidence
    // about this address: drop them and any in-flight discovery immediately.
    resetDiscovery()
    setDraft((current) => ({ ...current, address, accountIndex: null }))
  }

  /**
   * Account discovery for one address. Reopening the menu for a saved Lighter
   * wallet also re-reads the accounts, so an account that was not chosen the
   * first time can still be selected without re-typing the address.
   */
  const loadLighterAccounts = async (
    address: string,
  ): Promise<LighterAccountSummary[] | null> => {
    requestRef.current?.abort()
    const controller = new AbortController()
    requestRef.current = controller
    setBusy(true)
    setError(null)
    try {
      const found = await fetchLighterAccounts(address, controller.signal)
      if (controller.signal.aborted) return null
      setAccounts(found)
      setAccountsAddress(address)
      if (found.length === 0) {
        setEmptyWalletAddress(address)
        setInfo(
          'No Lighter account is associated with this address yet. Use it anyway to keep it selected — markers stay empty until it trades.',
        )
      }
      return found
    } catch (caught) {
      if (controller.signal.aborted) return null
      setError(
        caught instanceof Error && caught.message !== ''
          ? caught.message
          : 'Could not check Lighter accounts for this address',
      )
      return null
    } finally {
      if (!controller.signal.aborted) {
        setBusy(false)
        requestRef.current = null
      }
    }
  }

  /**
   * BTC-position check for a known account; informational only (markers use
   * trades). Each check carries its own identity and abort controller: only the
   * newest check for the current draft/exchange/address/account may set state,
   * so a delayed response can never show another account's empty state or error.
   */
  const loadBtcPosition = async (accountIndex: number) => {
    const key = `${draft.exchange}:${draft.address.trim().toLowerCase()}:${accountIndex}`
    positionRequestRef.current?.controller.abort()
    const controller = new AbortController()
    positionRequestRef.current = { controller, key }
    setPositionAccountIndex(accountIndex)
    setHasBtcPosition(null)
    setPositionError(null)
    const isCurrent = () =>
      !controller.signal.aborted && positionRequestRef.current?.key === key
    try {
      const position = await fetchLighterBtcPosition(accountIndex, controller.signal)
      if (!isCurrent()) return
      setHasBtcPosition(position !== null)
    } catch (caught) {
      if (!isCurrent()) return
      setPositionError(
        caught instanceof Error && caught.message !== ''
          ? caught.message
          : 'Could not read this account’s BTC position',
      )
    } finally {
      if (positionRequestRef.current?.key === key) positionRequestRef.current = null
    }
  }

  /** Discovery + position for the saved wallet when the menu opens. */
  const loadLighterWallet = async (address: string, accountIndex: number | null) => {
    const found = await loadLighterAccounts(address)
    if (found === null) return
    const resolved = found.some((account) => account.index === accountIndex)
      ? accountIndex
      : found.length === 1
        ? found[0].index
        : null
    if (resolved !== null) await loadBtcPosition(resolved)
  }

  const resolveLighterAccount = async (address: string, requestedIndex: number | null) => {
    const found = await loadLighterAccounts(address)
    if (found === null) return
    if (found.length === 0) return
    if (found.length === 1) {
      onSubmit({ exchange: 'lighter', address, lighterAccountIndex: found[0].index })
      return
    }
    if (requestedIndex !== null && found.some((account) => account.index === requestedIndex)) {
      onSubmit({ exchange: 'lighter', address, lighterAccountIndex: requestedIndex })
      return
    }
    setInfo(
      `This wallet owns ${found.length} Lighter accounts. Choose the account whose markers should be shown.`,
    )
  }

  // Re-read the saved wallet's accounts once per opening, and never let a
  // request outlive the form.
  const loadSavedWallet = useEffectEvent(() => {
    if (selection.exchange === 'lighter') {
      void loadLighterWallet(selection.address, selection.lighterAccountIndex)
    }
  })
  useEffect(() => {
    const timer = setTimeout(() => loadSavedWallet(), 0)
    return () => {
      clearTimeout(timer)
      requestRef.current?.abort()
      positionRequestRef.current?.controller.abort()
    }
  }, [])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const addressError = positionWalletAddressError(draft.address)
    if (addressError !== null) {
      setError(addressError)
      return
    }
    const address = draft.address.trim().toLowerCase()
    if (draft.exchange === 'hyperliquid') {
      onSubmit({ exchange: 'hyperliquid', address, lighterAccountIndex: null })
      return
    }
    void resolveLighterAccount(address, draft.accountIndex)
  }

  const draftAddress = draft.address.trim().toLowerCase()
  const emptyWalletConfirmed =
    draft.exchange === 'lighter' && emptyWalletAddress === draftAddress
  const showAccountSelect =
    draft.exchange === 'lighter' &&
    accounts.length > 1 &&
    accountsAddress === draftAddress
  const positionStatus =
    draft.exchange !== 'lighter'
      ? null
      : positionError !== null
        ? `Could not read the Bitcoin position: ${positionError}`
        : positionAccountIndex !== null && hasBtcPosition === false
          ? 'No open BTC position on this account. Markers appear from its trades.'
          : null

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-4">
      <div className={CHART_SETTINGS_DIALOG_BODY_CLASS}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={exchangeId}>Exchange</FieldLabel>
            <Select value={draft.exchange} onValueChange={handleExchangeChange}>
              <SelectTrigger id={exchangeId} size="sm" aria-label="Wallet exchange">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {POSITION_WALLET_EXCHANGES.map((exchange) => (
                    <SelectItem key={exchange} value={exchange}>
                      {POSITION_WALLET_EXCHANGE_LABELS[exchange]}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field data-invalid={error !== null}>
            <FieldLabel htmlFor={addressId}>Wallet address</FieldLabel>
            <Input
              id={addressId}
              value={draft.address}
              spellCheck={false}
              autoComplete="off"
              aria-invalid={error !== null}
              aria-describedby={`${addressId}-description`}
              onChange={(event) => handleAddressChange(event.target.value)}
              placeholder="0x…"
            />
            <FieldDescription id={`${addressId}-description`}>
              {isExamplePositionWallet(draft)
                ? 'Example wallet: a large public BTC trader on Hyperliquid. Enter your own address to see your trades. '
                : null}
              {draft.exchange === 'hyperliquid'
                ? 'Read-only Hyperliquid account address. No wallet connection, signature or API key.'
                : 'Read-only Lighter L1 address. Account index is resolved from this address.'}
            </FieldDescription>
          </Field>

          {showAccountSelect && (
            <Field>
              <FieldLabel htmlFor={accountId}>Lighter account</FieldLabel>
              <Select
                value={draft.accountIndex === null ? '' : String(draft.accountIndex)}
                onValueChange={handleAccountChange}
              >
                <SelectTrigger id={accountId} size="sm" aria-label="Lighter account">
                  <SelectValue placeholder="Choose an account" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {accounts.map((account) => (
                      <SelectItem key={account.index} value={String(account.index)}>
                        {lighterAccountLabel(account)}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <FieldDescription>
                Markers from two accounts are never mixed.
              </FieldDescription>
            </Field>
          )}

          {error !== null && <FieldError>{error}</FieldError>}
          {info !== null && (
            <p className="text-[0.625rem] text-muted-foreground" role="status">
              {info}
            </p>
          )}
          {positionStatus !== null && (
            <p className="text-[0.625rem] text-muted-foreground" role="status">
              {positionStatus}
            </p>
          )}
        </FieldGroup>
      </div>
      <DialogFooter className="shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="sm:mr-auto"
          disabled={busy}
          onClick={() => onSubmit(DEFAULT_POSITION_WALLET)}
        >
          <RotateCcwIcon data-icon="inline-start" />
          Reset
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        {emptyWalletConfirmed ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() =>
              onSubmit({
                exchange: 'lighter',
                address: draftAddress,
                lighterAccountIndex: null,
              })
            }
          >
            Use wallet anyway
          </Button>
        ) : null}
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? 'Checking…' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function PositionWalletDialog({
  open,
  selection,
  returnFocusId,
  onOpenChange,
  onSave,
}: {
  open: boolean
  selection: PositionWalletSelection
  returnFocusId: string
  onOpenChange: (open: boolean) => void
  onSave: (selection: PositionWalletSelection) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={CHART_SETTINGS_DIALOG_CONTENT_CLASS}
        overlayClassName={CHART_SETTINGS_DIALOG_OVERLAY_CLASS}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          document.getElementById(returnFocusId)?.focus()
        }}
      >
        <DialogHeader className="shrink-0">
          <DialogTitle>Wallet</DialogTitle>
          <DialogDescription>
            Position Markers wallet of this chart. The wallet exchange is independent of the
            candle exchange.
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <PositionWalletForm
            selection={selection}
            onCancel={() => onOpenChange(false)}
            onSubmit={(next) => {
              onSave(next)
              onOpenChange(false)
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
