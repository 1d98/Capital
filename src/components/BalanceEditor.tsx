import { createPortal } from 'react-dom'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw, ScanLine, Search } from 'lucide-react'
import { usePortfolio } from '../usePortfolio'
import { currency, money, numberValue } from '../utils'
import { previewChange, usesUnits } from '../balances'
import { Modal } from './UI'

export function BalanceEditor() {
  const { t, i18n } = useTranslation()
  const { state, updateBalances, hiddenBalances } = usePortfolio()
  const [opened, setOpened] = useState(false)
  const [draft, setDraft] = useState<Record<number, string>>({})
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reading, setReading] = useState<number | null>(null)
  const [scan, setScan] = useState<{ id: number; values: string[] } | null>(null)
  const readImage = async (id: number) => {
    setScan(null)
    setReading(id)
    setBusy(true)
    try {
      const values = await window.capital.scan()
      if (values) setScan({ id, values })
    } catch { setScan({ id, values: [] }) }
    finally { setBusy(false); setReading(null) }
  }
  const [original, setOriginal] = useState<typeof state>(null)
  if (!state?.assets.length) return null
  const launch = () => {
    setScan(null)
    setOriginal(state)
    setDraft({})
    setQuery('')
    setError('')
    setOpened(true)
  }
  const rows = opened && original ? original.assets.map(asset => ({
    asset, ...previewChange(asset, draft[asset.id] ?? '', state.rates),
  })) : []
  const changes = rows.filter(row => row.changed)
  const delta = changes.reduce((sum, row) => sum + row.byn, 0)
  const visible = rows.filter(({ asset }) => [asset.name, asset.institution, asset.currency].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const invalid = rows.some(row => row.invalid)
  const finish = () => {
    setOpened(false)
    setOriginal(null)
    setScan(null)
    setDraft({})
  }
  const close = () => { if (!busy) finish() }
  const save = async () => {
    if (busy || invalid || !changes.length) return
    setBusy(true)
    try {
      await updateBalances(changes.map(({ asset, amount }) => ({ id: asset.id, updatedAt: asset.updated_at, amount: amount! })))
      finish()
    } catch { setError(t('balances.conflict')) }
    finally { setBusy(false) }
  }
  return <>
    <button className="secondary-button balance-button" onClick={launch}><RefreshCw size={16} />{t('balances.title')}</button>
    {opened && createPortal(<Modal title={t('balances.title')} subtitle={t('balances.hint')} onClose={close}>
      <div className="balance-editor">
        <label className="search-field"><Search size={16} /><input placeholder={t('assets.search')} value={query} onChange={event => setQuery(event.target.value)} /></label>
        <div className="balance-list">
          {visible.map(({ asset, current, invalid: bad, changed, delta: change }) =>
            <div className="balance-item" key={asset.id}>
              <div><label htmlFor={'balance-' + asset.id}>{asset.name}
                <small>{asset.institution}</small>
              </label>
              {window.capital.canScan && ['cash','deposit'].includes(asset.category) &&
                <button className="text-link scan-button" disabled={busy || hiddenBalances} onClick={() => readImage(asset.id)}>
                  <ScanLine size={14} />{t(reading === asset.id ? 'scan.reading' : 'scan.title')}
                </button>}
              </div>
              <div className="balance-input">
                <small>{usesUnits(asset) ? t('fields.quantity') : asset.currency} · {hiddenBalances ? '••••' : current.toLocaleString(i18n.language, { maximumFractionDigits: 12 })}</small>
                <input id={'balance-' + asset.id} inputMode="decimal" autoComplete="off" disabled={busy}
                  placeholder="—" value={draft[asset.id] ?? ''} aria-invalid={bad}
                  onChange={event => setDraft({ ...draft, [asset.id]: event.target.value })} />
              </div>
              <span className={bad ? 'negative' : !changed ? 'unchanged' : change < 0 ? 'negative' : 'positive'}>{bad ? t('balances.invalid') : changed ?
                (hiddenBalances ? '••••' : (change > 0 ? '+' : '') + numberValue(change, 2) + ' ' + asset.currency) : '—'}</span>
              {scan?.id === asset.id && <div className="scan-results">
                <p>{scan.values.length ? t('scan.choose', { code: asset.currency }) : t('scan.empty')}</p>
                {scan.values.map(value => <button key={value} className="secondary-button" onClick={() => {
                  setDraft({ ...draft, [asset.id]: value })
                  setScan(null)
                }}>{value}</button>)}
                <button className="text-link" onClick={() => setScan(null)}>{t('common.close')}</button>
              </div>}
            </div>)}
          {!visible.length && <p className="empty-state">{t('fields.noResults')}</p>}
        </div>
        <div className="balance-total" aria-live="polite">
          <span>{t('balances.changed')} · {changes.length}</span>
          <strong>{!hiddenBalances && delta > 0 ? '+' : ''}{money(delta)} {currency()}</strong>
        </div>
        {(error || invalid) && <div className="form-error" role="alert">{error || t('balances.invalid')}</div>}
        <div className="modal-actions">
          <button className="secondary-button" disabled={busy} onClick={close}>{t('common.cancel')}</button>
          <button className="primary-button" disabled={busy || invalid || !changes.length} onClick={save}>{t('common.save')}</button>
        </div>
      </div>
    </Modal>, document.body)}
  </>
}
