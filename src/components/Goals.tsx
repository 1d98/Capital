import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Pencil, Plus, Target } from 'lucide-react'
import { usePortfolio } from '../usePortfolio'
import { Modal, SectionTitle } from './UI'
import { displayAmount, numberValue } from '../utils'
import { parseAmount } from '../balances'
import { useSettings } from '../useSettings'
import type { Goal } from '../types'

export function Goals() {
  const { t } = useTranslation()
  const { state, saveGoals } = usePortfolio()
  const { baseCurrency, hiddenBalances } = useSettings()
  const [index, setIndex] = useState<number | null>(null)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [basis, setBasis] = useState<Goal['basis']>('netWorth')
  const [assetId, setAssetId] = useState<number | null>(null)
  const [code, setCode] = useState(baseCurrency)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!state) return null
  const { goals = [], rates, metrics, assets } = state
  const accounts = new Map(assets.map(asset => [asset.id, asset]))
  const edit = (i: number) => {
    const goal = goals[i]
    setIndex(i)
    setName(goal?.name ?? '')
    setAmount(goal && !hiddenBalances ? String(goal.target) : '')
    setCode(goal?.currency ?? baseCurrency)
    setBasis(goal?.basis ?? 'netWorth')
    setAssetId(goal?.basis === 'asset' ? goal.assetId : null)
    setFailed(false)
  }
  const target = parseAmount(amount)
  const valid = !!target && !!name.trim() && (basis !== 'asset' || (assetId !== null && accounts.has(assetId)))
  const save = async (remove: boolean) => {
    if (busy || index === null) return
    const next = [...goals]
    if (remove) {
      if (!window.confirm(t('goals.confirm'))) return
      next.splice(index, 1)
    } else {
      if (!valid || !target) return
      const fields = { name: name.trim(), target, currency: code }
      next[index] = basis === 'asset' ? { ...fields, basis, assetId } : { ...fields, basis }
    }
    setBusy(true)
    try { await saveGoals(next); setIndex(null) }
    catch { setFailed(true) }
    finally { setBusy(false) }
  }
  const basisName = (value: 'netWorth' | 'liquid') => t(value === 'liquid' ? 'assets.liquid' : 'overview.netWorth')
  return <section className="panel goals">
    <SectionTitle title={t('goals.title')} subtitle={!goals.length ? t('goals.hint') : undefined}
      action={<button className="text-link" onClick={() => edit(goals.length)}><Plus size={16} />{t('goals.add')}</button>} />
    {goals.map((goal, i) => {
      const rate = rates.find(item => item.code === goal.currency)!
      const account = goal.basis === 'asset' && goal.assetId !== null ? accounts.get(goal.assetId) : undefined
      const byn = goal.basis === 'asset' ? account?.bynValue : metrics[goal.basis]
      const actual = byn === undefined ? null : byn * rate.scale / rate.rate
      const percent = actual === null ? null : Math.max(0, Math.min(100, actual / goal.target * 100))
      return <button className="goal-row" key={i} onClick={() => edit(i)}>
        <span><strong>{goal.name}</strong><small>{goal.basis === 'asset' ? account?.name ?? t('goals.missing') : basisName(goal.basis)}</small></span>
        <span><span>{actual === null ? '—' : displayAmount(actual)} / {displayAmount(goal.target)} {goal.currency}</span>
          {percent !== null && <progress value={percent} max={100} />}</span>
        <strong>{percent === null ? '—' : numberValue(percent, 1) + '%'}</strong><Pencil size={15} />
      </button>
    })}
    {index !== null && <Modal icon={<Target size={22} />} title={goals[index] ? t('goals.edit') : t('goals.add')} subtitle={t('goals.hint')} onClose={() => !busy && setIndex(null)}>
      <form className="goal-form" onSubmit={event => { event.preventDefault(); void save(false) }}>
        <label>{t('form.name')}<input autoFocus maxLength={80} required value={name} onChange={event => setName(event.target.value)} /></label>
        <label>{t('goals.basis')}<select value={basis} onChange={event => setBasis(event.target.value as Goal['basis'])}>
          <option value="netWorth">{basisName('netWorth')}</option><option value="liquid">{basisName('liquid')}</option>
          <option value="asset">{t('goals.account')}</option>
        </select></label>
        {basis === 'asset' && <label>{t('goals.source')}
          <select required value={assetId ?? ''} onChange={event => setAssetId(Number(event.target.value))}>
            <option value="" disabled>{t(assets.length ? 'goals.choose' : 'goals.empty')}</option>
            {assets.map(asset => <option key={asset.id} value={asset.id}>
              {[asset.name, asset.institution, asset.currency].filter(Boolean).join(' · ')}
            </option>)}
          </select>
        </label>}
        <div className="goal-target">
          <label>{t('goals.target')}<input required inputMode="decimal" autoComplete="off" placeholder="0,00" value={amount}
            onChange={event => {
              const raw = event.target.value
              const value = /\s/.test(raw) && parseAmount(raw) !== null ? raw.replace(/\s/g, '') : raw
              if (/^\d{0,16}([.,]\d{0,2})?$/.test(value)) setAmount(value.replace(/^([.,])/, '0$1'))
            }} /></label>
          <label>{t('form.currency')}<select value={code} onChange={event => setCode(event.target.value as Goal['currency'])}>
            {rates.map(item => <option key={item.code}>{item.code}</option>)}
          </select></label>
        </div>
        {failed && <p role="alert">{t('balances.conflict')}</p>}
        <div className="modal-actions">
          {goals[index] && <button type="button" className="danger-button" disabled={busy} onClick={() => save(true)}>{t('fields.delete')}</button>}
          <button type="submit" className="primary-button" disabled={busy || !valid}>{t('common.save')}</button>
        </div>
      </form>
    </Modal>}
  </section>
}
