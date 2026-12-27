import { Goals } from '../components/Goals'
import { BalanceEditor } from '../components/BalanceEditor'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { WealthChart } from '../components/WealthChart'
import { periods, type Period } from '../chartPeriods'
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, ChevronRight, Eye, EyeOff, Plus } from 'lucide-react'
import { AssetIcon, Change, DonutLegend, SectionTitle } from '../components/UI'
import { money, numberValue, currency, displayAmount } from '../utils'
import { useSettings } from '../useSettings'
import { usePortfolio } from '../usePortfolio'
import { historyForPeriod } from '../finance'
import type { Page } from '../types'

const colors: Record<string, string> = {
  property: 'var(--accent)', deposit: 'var(--chart-green)', investment: '#c19b6d', cash: '#859bb3',
  vehicle: '#968bb7', crypto: '#c87f81', other: '#a3a6ac',
}

export default function Dashboard({ onNavigate, onAdd, onAssets }: { onAssets: (category?: string) => void; onNavigate: (page: Page) => void; onAdd: () => void }) {
  const { t, i18n } = useTranslation()
  const { hiddenBalances, toggleBalances } = useSettings()
  const { state } = usePortfolio()
  const [period, setPeriod] = useState<Period>(12)
  const [today] = useState(() => new Date())
  const [activeSegment, setActiveSegment] = useState<number | null>(null)
  if (!state) return null
  const { metrics } = state
  const history = period ? historyForPeriod(state.history, period) : state.history
  const grouped = state.assets.reduce<Record<string, number>>((result, asset) => { result[asset.category] = (result[asset.category] || 0) + asset.bynValue; return result }, {})
  const allocation = Object.entries(grouped).map(([category, value]) => ({ category, label: t(`categories.${category}`), value, color: colors[category] ?? colors.other })).sort((a, b) => b.value - a.value)
  const selectedSegment = activeSegment === null ? null : allocation[activeSegment]
  const sortedAssets = [...state.assets].sort((a, b) => b.bynValue - a.bynValue)
  const previous = history.length > 1 ? history[0].net_worth : metrics.netWorth
  const difference = metrics.netWorth - previous
  const growth = previous ? difference / Math.abs(previous) * 100 : 0
  const date = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(today)
  const health = Math.max(0, Math.min(100, Math.round(100 - metrics.debtShare * 1.5 + Math.min(15, metrics.liquid / Math.max(metrics.assets, 1) * 20))))
  const nextPayments = state.liabilities.filter(item => item.balance > 0).reduce((sum, item) => sum + item.monthly_payment, 0)

  return <>
    <header className="page-header overview-heading"><div>
      <h1>{t('overview.title')}</h1>
      {state.demoMode && <span className="demo-badge">{t('common.demo')}</span>}
    </div><div className="header-actions"><button type="button" className="date-button" onClick={() => onNavigate('calendar')}><CalendarDays size={16} />{date}</button><BalanceEditor /><button className="primary-button" onClick={onAdd}><Plus size={16} />{t('common.addAsset')}</button></div></header>
    <section className="summary-grid panel">
      <article className="net-worth-card"><div className="card-top"><span>{t('overview.netWorth')}</span><button className="dark-icon-button" aria-pressed={hiddenBalances} onClick={toggleBalances} aria-label={t('settings.hideBalances')}>{hiddenBalances ? <Eye size={18} /> : <EyeOff size={18} />}</button></div><div className="net-worth-value">{money(metrics.netWorth)} <small>{currency()}</small></div><div className="net-worth-bottom">
          {history.length > 1 && <>
            {previous !== 0 && <span className={`gain-pill ${growth >= 0 ? 'positive' : 'negative'}`}>
              {growth >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}{numberValue(Math.abs(growth), 1)}%
            </span>}
            <span>{difference >= 0 ? '+' : '−'}{money(Math.abs(difference))} {currency()}</span>
          </>}
          <span>{t(periods[period])}</span>
        </div>
      </article>
      <article className="summary-card">
        <div className="card-top">{t('overview.assets')}</div>
        <div className="summary-value">{money(metrics.assets)} <small>{currency()}</small></div>
        <div className="summary-bottom">{t('assets.liquid')} · {money(metrics.liquid)} {currency()}</div>
      </article>
      <article className="summary-card">
        <div className="card-top">{t('overview.liabilities')}</div>
        <div className="summary-value">{money(metrics.liabilities)} <small>{currency()}</small></div>
        <div className="summary-bottom">{t('liabilities.monthly')} · {money(nextPayments)} {currency()}</div>
      </article>
    </section>
    <section className="dashboard-main-grid">
      <WealthChart history={history} period={period} onPeriod={setPeriod} />
      <article className="panel allocation-panel">
        <SectionTitle title={t('overview.allocation')} />
        {metrics.assets > 0 ? <><div className="donut-wrap" onMouseLeave={() => setActiveSegment(null)}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie isAnimationActive={false} data={allocation} dataKey="value" innerRadius={68} outerRadius={82} onClick={(_, index) => onAssets(allocation[index].category)} paddingAngle={1.5} cornerRadius={1} stroke="none" onMouseEnter={(_, index) => setActiveSegment(index)}>{allocation.map(item => <Cell key={item.label} fill={item.color} opacity={activeSegment === null || selectedSegment === item ? 1 : 0.5} />)}</Pie></PieChart></ResponsiveContainer><div className="donut-center">
          <strong>{selectedSegment ? numberValue(selectedSegment.value / metrics.assets * 100, 1) + '%' : state.assets.length}</strong>
          <span>{selectedSegment?.label ?? t('assets.count')}</span>
        </div></div><DonutLegend items={allocation} onHighlight={setActiveSegment} onSelect={onAssets} />
        </> : <div className="empty-state">{t('fields.emptyText')}</div>}
        <button className="text-link allocation-link" onClick={() => onAssets()}>{t('common.allAssets')} <ArrowRight size={15} /></button></article>
    </section>
    <section className="panel currency-panel"><div className="currency-heading"><div><div><h3>{t('overview.rates')}</h3><p>{state.lastSync ? new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(state.lastSync)) : t('fields.offline')}</p></div></div>{state.demoMode && <span className="demo-badge">{t('common.demo')}</span>}</div><div className="rates-list">{state.rates.filter(rate => ['USD','EUR','RUB','CNY'].includes(rate.code)).map(rate => <div className="rate-item" key={rate.code}><div><span className="rate-name">{rate.code === 'RUB' && '100 '}{rate.code} <i>/ BYN</i></span><small>{t(`currencies.${rate.code.toLowerCase()}`)}</small></div><div className="rate-number"><strong>{(rate.rate / rate.scale * (rate.code === 'RUB' ? 100 : 1)).toLocaleString(i18n.language, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</strong></div></div>)}</div></section>
    <Goals />
    <section className="bottom-grid">
      <article className="panel assets-preview"><SectionTitle title={t('overview.largest')} subtitle={t('overview.largestHint')} action={<button className="text-link" onClick={() => onAssets()}>{t('common.all')} <ChevronRight size={15} /></button>} /><div className="asset-list">{sortedAssets.slice(0, 4).map(asset => <div className="asset-row" key={asset.id}><div className="asset-icon"><AssetIcon type={asset.icon} /></div><div className="asset-description"><strong>{asset.name}</strong><span title={asset.institution}>{asset.institution}</span></div><div className="asset-value"><strong>{money(asset.bynValue)} {currency()}</strong>{asset.currency !== currency() && <span>{displayAmount(asset.value)} {asset.currency}</span>}</div><Change value={asset.expected_return} /></div>)}</div>{!state.assets.length && <div className="empty-state">{t('fields.emptyText')}</div>}</article>
      <article className="panel insight-card"><h3>{t('overview.pulse')}</h3><p>{t('assets.liquid')}: {money(metrics.liquid)} {currency()} · {t('assets.foreign')}: {numberValue(metrics.foreignShare, 1)}%</p>{metrics.assets > 0 && <><div className="health-row"><span>{t('overview.health')}</span><strong>{health} / 100</strong></div><div className="health-bar"><i style={{ width: `${health}%` }} /></div></>}<button className="text-link" onClick={() => onNavigate('forecast')}>{t('overview.viewForecast')} <ArrowRight size={15} /></button></article>
    </section>
  </>
}
