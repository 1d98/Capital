import type { Asset, Rate } from './types'

export const usesUnits = (asset: Asset) => ['investment', 'crypto'].includes(asset.category)

export function parseAmount(raw: string) {
  if (!/^(?:\d+|\d{1,3}(?:[\u00a0\u202f ]\d{3})+)(?:[.,]\d+)?$/.test(raw.trim())) return null
  const value = raw.trim().replace(/[\u00a0\u202f ]/g, '').replace(',', '.')
  const amount = Number(value)
  return amount <= 1e15 ? amount : null
}

export function previewChange(asset: Asset, raw: string, rates: Rate[]) {
  const units = usesUnits(asset)
  const current = units ? asset.quantity : asset.value
  const amount = raw.trim() ? parseAmount(raw) : current
  const invalid = amount === null || (units && amount <= 0)
  const changed = !invalid && amount !== current
  const rate = rates.find(item => item.code === asset.currency)
  const delta = changed ? (amount! - current) * (units ? asset.unit_price : 1) : 0
  return { current, amount, invalid, changed, delta, byn: rate ? delta * rate.rate / rate.scale : delta }
}
