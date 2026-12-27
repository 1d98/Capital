import { createRequire } from 'node:module'
import { expect, it } from 'vitest'
import { parseAmount } from '../src/balances'
import { valueBreakdown } from '../src/finance'
const { amounts } = createRequire(import.meta.url)('../electron/amounts.cjs')

it('accepts localized amounts and rejects invalid values', () => {
  expect(parseAmount('1 234,56')).toBe(1234.56)
  expect(parseAmount('0')).toBe(0)
  for (const raw of ['-1', 'Infinity', '12,2.1', '12 34', '']) expect(parseAmount(raw)).toBeNull()
})

it('offers only decimal amounts from a screenshot', () => {
  expect(amounts(['Карта 4232 1234 4232 3222', '1 234,56 BYN', '20.12.2026', '1234.56', '2,50%', '−40.00', 'USD 70.90'])).toEqual(['1234.56', '70.90'])
})

it('separates a currency effect from other balance changes', () => {
  const opening = { amount: 100, byn: 300, currency: 'USD' as const, recorded: '' }
  const closing = { ...opening, amount: 150, byn: 600 }
  expect(valueBreakdown([closing, opening])).toEqual({ change: 300, fx: 100, other: 200 })
  expect(valueBreakdown([{ ...closing, amount: 0, byn: 0 }, opening])).toEqual({ change: -300 })
})

it('reads an offline balance from an image with the cross-platform engine', async () => {
  const require = createRequire(import.meta.url)
  const { scanAmounts } = require('../electron/ocr.cjs')
  const sharp = require('sharp')
  const screenshot = await sharp(Buffer.from(
    '<svg width="640" height="160" xmlns="http://www.w3.org/2000/svg"><rect width="640" height="160" fill="white"/><text x="40" y="100" font-family="Arial,sans-serif" font-size="54">12 345,67 BYN</text></svg>',
  )).png().toBuffer()
  expect(await scanAmounts(screenshot)).toContain('12345.67')
}, 30000)
