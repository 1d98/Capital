import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDownToLine, ArrowUpFromLine, Bitcoin, CheckCircle2, ChevronRight, CircleDollarSign, Database, Globe2, Landmark, RefreshCw, Unplug, WalletCards } from 'lucide-react'
import { SectionTitle } from '../components/UI'
import { usePortfolio } from '../usePortfolio'

export default function DataPage() {
  const { t, i18n } = useTranslation()
  const { state, refreshRates, exportJson, importJson, backup, reset, notify } = usePortfolio()
  const [busy, setBusy] = useState('')
  if (!state) return null
  const action = async (name: string, operation: () => Promise<{ canceled: boolean } | unknown>, success: string) => {
    setBusy(name)
    try {
      const result = await operation()
      if (typeof result === 'object' && result !== null && 'canceled' in result && result.canceled) return
      const rateResult = result as { rateStatus?: string; rateError?: string } | null
      if (rateResult?.rateStatus === 'offline') {
        notify({ kind: 'error', message: [t('fields.offline'), rateResult.rateError].filter(Boolean).join(' ') })
        return
      }
      notify({ kind: 'success', message: success })
    }
    catch { /* PortfolioProvider reports the failed operation. */ }
    finally { setBusy('') }
  }
  const clear = () => { if (window.confirm(t('data.clearConfirm'))) reset(false) }
  const restoreDemo = () => { if (window.confirm(t('settings.reset'))) reset(true) }
  const sources = [
    { title: t('data.nbrb'), text: t('data.nbrbText'), icon: 'НБ', updated: state.lastSync, offline: state.rateStatus === 'offline' },
    { title: 'CoinGecko', text: t('data.cryptoText'), icon: <Bitcoin size={21} />, updated: state.lastCryptoSync, offline: !state.lastCryptoSync },
    { title: t('data.banks'), text: t('data.banksText'), icon: <Landmark size={20} /> },
    { title: t('data.securities'), text: t('data.securitiesText'), icon: <CircleDollarSign size={20} /> },
  ]
  return <>
    <header className="page-header">
      <div><h1>{t('data.title')}</h1><p>{t('data.subtitle')}</p></div>
      <button className="secondary-button" disabled={Boolean(busy) || !state.externalRequests} onClick={() => action('rates', refreshRates, t('fields.online'))}>
        <RefreshCw size={15} className={busy === 'rates' ? 'rotated' : ''} />{t('data.refresh')}
      </button>
    </header>
    <section className="sources-grid">
      <SectionTitle title={t('data.sources')} />
      {sources.map(source => {
        const manual = source.offline === undefined
        const connected = !manual && state.externalRequests && !source.offline
        const status = manual ? t('data.manual') : !state.externalRequests ? t('settings.requestsDisabled') : connected ? t('data.connected') : t('fields.offline')
        return <article className="source-card" key={source.title}>
          <div className="source-mark">{source.icon}</div>
          <div><h3>{source.title}</h3><p>{source.text}</p></div>
          <span className={connected ? 'connection-status online' : 'connection-status'}>{connected && <i />}{status}</span>
          {manual
            ? <button className="text-link" onClick={() => notify({ kind: 'info', message: t('fields.guideText') })}>{t('data.how')} <ChevronRight size={15} /></button>
            : <span className="sync-date">{source.updated ? new Date(source.updated).toLocaleString(i18n.language, { dateStyle: 'short', timeStyle: 'short' }) : '—'}</span>}
        </article>
      })}
    </section>
    <section className="data-management-grid">
      <article><SectionTitle title={t('data.backup')} subtitle={t('data.backupHint')} /><div className="data-action"><div className="data-action-icon"><ArrowDownToLine size={20} /></div><div><strong>{t('data.export')}</strong><p>{t('data.exportText')}</p></div><button className="secondary-button" disabled={Boolean(busy)} onClick={() => action('export', exportJson, t('fields.exported'))}>{t('data.exportShort')} <ChevronRight size={15} /></button></div><div className="data-action"><div className="data-action-icon"><ArrowUpFromLine size={20} /></div><div><strong>{t('data.import')}</strong><p>{t('data.importText')}</p></div><button className="secondary-button" disabled={Boolean(busy)} onClick={() => action('import', importJson, t('fields.imported'))}>{t('data.importShort')} <ChevronRight size={15} /></button></div><div className="data-action"><div className="data-action-icon"><Database size={20} /></div><div><strong>{t('data.sqliteBackup')}</strong><p>capital.db</p></div><button className="secondary-button" disabled={Boolean(busy)} onClick={() => action('backup', backup, t('fields.exported'))}>{t('data.exportShort')} <ChevronRight size={15} /></button></div></article>
      <article><SectionTitle title={t('data.storage')} subtitle={t('data.storageHint')} /><div className="storage-visual"><div className="database-icon"><Database size={26} /></div><div><strong>SQLite</strong><span>capital.db</span></div><span className="connection-status"><i />{t('data.connected')}</span></div><div className="storage-details"><div><span><WalletCards size={15} />{t('data.assets')}</span><strong>{state.assets.length}</strong></div><div><span><Globe2 size={15} />{t('data.rateCount')}</span><strong>{Math.max(0, state.rates.length - 1)}</strong></div><div><span><Unplug size={15} />{t('settings.externalRequests')}</span><strong>{state.externalRequests ? t('settings.requestsEnabled') : t('settings.requestsDisabled')}</strong></div></div><div className="safe-note"><CheckCircle2 size={16} />{t('data.safe')}</div></article>
    </section>
    <section className="demo-zone"><div><h3>{t('data.clean')}</h3></div><div className="header-actions"><button className="secondary-button" onClick={restoreDemo}>{t('data.demoMode')}</button><button className="danger-button" onClick={clear}>{t('data.clear')}</button></div></section>
  </>
}
