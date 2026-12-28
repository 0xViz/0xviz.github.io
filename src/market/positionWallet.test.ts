import { describe, it, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_POSITION_WALLET,
  POSITION_WALLET_ADDRESS_FORMAT_ERROR,
  POSITION_WALLET_ADDRESS_MISSING_ERROR,
  POSITION_WALLET_STORAGE_KEY,
  SHARED_POSITION_WALLET_STORAGE_KEY,
  isExamplePositionWallet,
  positionWalletAddressError,
  positionWalletSelectionKey,
  positionWalletShortLabel,
  positionWalletStore,
  sanitizePositionWalletSelection,
} from './positionWallet.ts'

const memory = new Map<string, string>()

beforeEach(() => {
  memory.clear()
  globalThis.localStorage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => void memory.set(key, value),
  } as unknown as Storage
})

describe('wallet address validation', () => {
  it('accepts an EVM address and rejects everything else with a readable message', () => {
    assert.equal(positionWalletAddressError('0xE8c1a8c7A94AC89b138FC8B2Bd8A09bfA2E1AcDe'), null)
    assert.equal(positionWalletAddressError('  '), POSITION_WALLET_ADDRESS_MISSING_ERROR)
    assert.equal(positionWalletAddressError('0x123'), POSITION_WALLET_ADDRESS_FORMAT_ERROR)
    assert.equal(
      positionWalletAddressError('0xE8c1a8c7A94AC89b138FC8B2Bd8A09bfA2E1AcDe00'),
      POSITION_WALLET_ADDRESS_FORMAT_ERROR,
    )
    assert.equal(positionWalletAddressError(null), POSITION_WALLET_ADDRESS_MISSING_ERROR)
  })
})

describe('selection sanitizing', () => {
  it('lower-cases a valid address and keeps the exchange', () => {
    assert.deepEqual(
      sanitizePositionWalletSelection({
        exchange: 'lighter',
        address: '0xAAAABBBBCCCCDDDDEEEEFFFF0000111122223333',
        lighterAccountIndex: 7,
      }),
      {
        exchange: 'lighter',
        address: '0xaaaabbbbccccddddeeeeffff0000111122223333',
        lighterAccountIndex: 7,
      },
    )
  })

  it('falls back to the built-in Hyperliquid wallet instead of failing', () => {
    for (const value of [null, undefined, 42, {}, { exchange: 'nope', address: 'nope' }]) {
      const sanitized = sanitizePositionWalletSelection(value)
      assert.equal(sanitized.exchange, 'hyperliquid')
      assert.equal(sanitized.address, DEFAULT_POSITION_WALLET.address)
      assert.equal(sanitized.lighterAccountIndex, null)
    }
  })

  it('falls back to the whole built-in wallet when only the address is invalid', () => {
    // A corrupted record must not pair a kept Lighter exchange/index with the
    // built-in Hyperliquid address.
    for (const value of [
      { exchange: 'lighter', address: 'bad', lighterAccountIndex: 5 },
      { exchange: 'lighter', address: '', lighterAccountIndex: 0 },
      { exchange: 'hyperliquid', address: '0x123', lighterAccountIndex: 7 },
    ]) {
      assert.deepEqual(sanitizePositionWalletSelection(value), DEFAULT_POSITION_WALLET)
    }
  })

  it('drops an invalid or out-of-range Lighter account index', () => {
    const address = '0xAAAABBBBCCCCDDDDEEEEFFFF0000111122223333'
    assert.equal(
      sanitizePositionWalletSelection({
        exchange: 'lighter',
        address,
        lighterAccountIndex: -1,
      }).lighterAccountIndex,
      null,
    )
    assert.equal(
      sanitizePositionWalletSelection({
        exchange: 'lighter',
        address,
        lighterAccountIndex: 1.5,
      }).lighterAccountIndex,
      null,
    )
    assert.equal(
      sanitizePositionWalletSelection({
        exchange: 'lighter',
        address,
        lighterAccountIndex: Number.MAX_SAFE_INTEGER + 2,
      }).lighterAccountIndex,
      null,
    )
  })

  it('never keeps a Lighter index on a Hyperliquid selection', () => {
    assert.equal(
      sanitizePositionWalletSelection({
        exchange: 'hyperliquid',
        address: DEFAULT_POSITION_WALLET.address,
        lighterAccountIndex: 12,
      }).lighterAccountIndex,
      null,
    )
  })
})

describe('selection identity and label', () => {
  it('changes the key when exchange, address or Lighter account changes', () => {
    const base = { ...DEFAULT_POSITION_WALLET }
    const address = '0xaaaabbbbccccddddeeeeffff0000111122223333'
    assert.notEqual(
      positionWalletSelectionKey(base),
      positionWalletSelectionKey({ exchange: 'lighter', address, lighterAccountIndex: null }),
    )
    assert.notEqual(
      positionWalletSelectionKey({ exchange: 'lighter', address, lighterAccountIndex: null }),
      positionWalletSelectionKey({ exchange: 'lighter', address, lighterAccountIndex: 4 }),
    )
  })

  it('recognizes only the built-in wallet as the example', () => {
    const { address } = DEFAULT_POSITION_WALLET
    assert.equal(isExamplePositionWallet(DEFAULT_POSITION_WALLET), true)
    assert.equal(
      isExamplePositionWallet({ exchange: 'hyperliquid', address: ` ${address.toUpperCase()} ` }),
      true,
    )
    assert.equal(isExamplePositionWallet({ exchange: 'lighter', address }), false)
    assert.equal(
      isExamplePositionWallet({ exchange: 'hyperliquid', address: `0x${'1'.repeat(40)}` }),
      false,
    )
  })

  it('labels the exchange, a shortened address and an explicit account', () => {
    assert.equal(
      positionWalletShortLabel({
        exchange: 'lighter',
        address: '0x1234567890abcdef1234567890abcdef12345678',
        lighterAccountIndex: 42,
      }),
      'Lighter · 0x1234…5678 · #42',
    )
  })
})

describe('per-panel wallet', () => {
  it('seeds a panel from the former global wallet and then keeps its own', () => {
    const shared = {
      exchange: 'lighter' as const,
      address: '0xaaaabbbbccccddddeeeeffff0000111122223333',
      lighterAccountIndex: 9,
    }
    memory.set(SHARED_POSITION_WALLET_STORAGE_KEY, JSON.stringify(shared))
    assert.deepEqual(positionWalletStore.get('panel-a'), shared)

    positionWalletStore.set('panel-a', DEFAULT_POSITION_WALLET)
    assert.deepEqual(positionWalletStore.get('panel-a'), DEFAULT_POSITION_WALLET)
    assert.deepEqual(positionWalletStore.get('panel-b'), shared)
    assert.deepEqual(JSON.parse(memory.get(POSITION_WALLET_STORAGE_KEY) ?? ''), {
      'panel-a': DEFAULT_POSITION_WALLET,
    })
  })
})
