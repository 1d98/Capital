import { periods, type Period } from '../chartPeriods'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SectionTitle } from './UI'
import { useSettings } from '../useSettings'
import { currency, fromByn, money } from '../utils'
import type { Snapshot } from '../types'

const series = [
  { key: 'net_worth', label: 'overview.netWorth', color: 'var(--accent)' },
  { key: 'assets', label: 'nav.assets', color: 'var(--chart-green)' },
  { key: 'liabilities', label: 'nav.liabilities', color: 'var(--chart-orange)' },
] as const

interface Props {
  history: Snapshot[]
  period: Period
  onPeriod: (period: Period) => void
}

export function WealthChart({ history, period, onPeriod }: Props) {
  const { t, i18n } = useTranslation()
  const { hiddenBalances } = useSettings()
  const [metric, setMetric] = useState<typeof series[number]>(series[0])
  const shortDate = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', year: period ? undefined : '2-digit' })
  const fullDate = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long' })
  const tick = new Intl.NumberFormat(i18n.language, { notation: 'compact', maximumSignificantDigits: 5 })
  const data = history.map(item => ({ time: Date.parse(item.date + 'T12:00:00'), value: item[metric.key] }))
  const first = data[0]
  const last = data.at(-1)
  const flat = data.every(point => point.value === first.value)

  return <article className="panel chart-panel">
    <SectionTitle title={t('overview.dynamics')} action={
      <div className="segmented small">
        {([3, 6, 12, 0] as const).map(months =>
          <button key={months} aria-pressed={period === months} className={period === months ? 'active' : ''}
            onClick={() => onPeriod(months)}>{t(periods[months])}</button>)}
      </div>
    } />
    <div className="metric-switch">
      {series.map(item => <button key={item.key} aria-pressed={metric === item} onClick={() => setMetric(item)}>
        <i style={{ background: item.color }} />{t(item.label)}
      </button>)}
    </div>
    <div className="series-value" aria-live="polite">
      {data.length > 1 && <span>{money(first.value)} →</span>}
      {last && <strong>{money(last.value)} <small>{currency()}</small></strong>}
      {data.length < 2 && <span>{t('overview.shortHistory')}</span>}
    </div>
    <div className="wealth-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 6 }}>
          <defs>
            <linearGradient id="wealthFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={metric.color} stopOpacity={0.14} />
              <stop offset="100%" stopColor={metric.color} stopOpacity={0.015} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 4" />
          <XAxis dataKey="time" type="number" domain={['dataMin','dataMax']} ticks={data.map(item => item.time)}
            tickFormatter={v => shortDate.format(v)} axisLine={false} tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 12 }} dy={9} minTickGap={18} />
          <YAxis ticks={flat && last ? [last.value] : undefined} width="auto" domain={['auto', 'auto']} axisLine={false} tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 12 }} tickCount={5}
            tickFormatter={v => hiddenBalances ? '••••' : tick.format(fromByn(v))} />
          <Tooltip content={({ active, payload }) => active && payload?.length ?
            <div className="chart-tooltip"><span>{fullDate.format(payload[0].payload.time)}</span>
              <strong>{money(Number(payload[0].value))} {currency()}</strong></div> : null} />
          <Area type="monotone" dataKey="value" stroke={metric.color} strokeWidth={2} fill="url(#wealthFill)"
            isAnimationActive={false} dot={({ cx, cy, index }) => index === data.length - 1
              ? <circle key={index} cx={cx} cy={cy} r={4} fill={metric.color} stroke="var(--bg)" strokeWidth={1.5} />
              : <g key={index} />}
            activeDot={{ r: 5, fill: 'var(--paper)', stroke: metric.color, strokeWidth: 3 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
    {history.length > 1 && <div className="period-breakdown">
      {(['assets', 'liabilities'] as const).map(key => {
        const change = history.at(-1)![key] - history[0][key]
        return <span key={key}>{t('nav.' + key)} <strong>{!hiddenBalances && change > 0 ? '+' : ''}{money(change)} {currency()}</strong></span>
      })}
    </div>}
  </article>
}
