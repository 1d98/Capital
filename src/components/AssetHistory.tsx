import { valueBreakdown } from '../finance'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from './UI'
import { displayAmount } from '../utils'
import { estimatedInterest } from '../calendar'
import type { Asset, AssetValue } from '../types'

export function AssetHistory({ asset, onClose }: { asset: Asset; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const [values, setValues] = useState<AssetValue[]>([])
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    window.capital.assetHistory(asset.id).then(rows => { if (active) setValues(rows) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [asset.id, asset.updated_at, asset.bynValue])
  const [asOf] = useState(() => new Date().toLocaleDateString('sv-SE'))
  const interest = estimatedInterest(asset, asOf)
  const breakdown = valueBreakdown(values)
  const format = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short', timeStyle: 'short' })
  return <Modal title={asset.name} subtitle={t('tracking.history')} onClose={onClose}>
    {interest !== null && <div className="estimate">
      <strong>{t('tracking.estimate')} · {displayAmount(interest)} {asset.currency}</strong>
      <p>{t('tracking.estimateHint', { date: asset.interest_start_date })}</p>
    </div>}
    {asset.category === 'deposit' && interest === null && <p className="field-hint">{t('tracking.needRate')}</p>}
    {failed && <p role="alert">{t('tracking.failed')}</p>}
    {breakdown && <div className="attribution">
      <div>{t('tracking.total')}<strong>{displayAmount(breakdown.change)} BYN</strong></div>
      {breakdown.fx !== undefined && asset.currency !== 'BYN' && <>
        <div>{t('tracking.fx')}<strong>{displayAmount(breakdown.fx)} BYN</strong></div>
        <div>{t('tracking.other')}<strong>{displayAmount(breakdown.other)} BYN</strong></div>
      </>}
      <p className="field-hint">{t('tracking.note')}</p>
    </div>}
    <div className="history-list">
      {values.map((row, i) => <div key={i}>
        <time>{format.format(new Date(row.recorded))}</time>
        <span>{displayAmount(row.amount)} {row.currency}</span>
        <strong>{displayAmount(row.byn)} BYN</strong>
      </div>)}
    </div>
    {values.length === 1 && <p className="field-hint">{t('overview.shortHistory')}</p>}
  </Modal>
}
