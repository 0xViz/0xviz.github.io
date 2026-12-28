import assert from 'node:assert/strict'
import { it } from 'node:test'
import { COLOR_PICKER_FLAT_COLORS } from './colorPickerPalette.ts'
import { hexToHsv, hsvToHex } from './hsvColor.ts'

it('converts known colors', () => {
  assert.equal(hsvToHex({ h: 0, s: 1, v: 1 }), '#FF0000')
  assert.equal(hsvToHex({ h: 120, s: 1, v: 1 }), '#00FF00')
  assert.equal(hsvToHex({ h: 240, s: 1, v: 0.5 }), '#000080')
  assert.equal(hsvToHex({ h: 360, s: 1, v: 1 }), '#FF0000')
  assert.deepEqual(hexToHsv('#808080'), { h: 0, s: 0, v: 128 / 255 })
})

it('gives every color back unchanged', () => {
  for (const hex of [...COLOR_PICKER_FLAT_COLORS, '#0B1420', '#FDF6E3', '#010203', '#FE00FF']) {
    assert.equal(hsvToHex(hexToHsv(hex)), hex.toUpperCase())
  }
})
