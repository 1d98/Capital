import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PortfolioContext, type Notice } from './portfolio-context'
import type { AssetInput, LiabilityInput, PortfolioState } from './types'
import { useSettings } from './useSettings'
import { configureDisplayCurrency } from './utils'

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { hiddenBalances, baseCurrency, rateNotifications } = useSettings()
  const [state, setState] = useState<PortfolioState | null>(null)
  configureDisplayCurrency(baseCurrency, state?.rates || [])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { t } = useTranslation()
  const [notice, notify] = useState<Notice | null>(null)
  const dismiss = useCallback(() => notify(null), [])

  const reload = useCallback(async () => {
    setError('')
    try {
      if (!window.capital) throw new Error('Для работы с базой запустите приложение через npm run dev')
      setState(await window.capital.getState())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(reload, 0)
    return () => window.clearTimeout(timer)
  }, [reload])
  useEffect(() => window.capital?.onUpdated(next => {
    setState(next)
    if (rateNotifications && next.rateStatus === 'online' && next.lastSync) {
      notify(current => current ?? { kind: 'success', message: t('data.refreshed'), background: true })
    }
  }), [rateNotifications, t])

  const run = async <T,>(operation: () => Promise<T>): Promise<T> => {
    dismiss()
    try { return await operation() }
    catch (reason) {
      notify({ kind: 'error', message: reason instanceof Error ? reason.message : String(reason) })
      throw reason
    }
  }
  const update = (operation: () => Promise<PortfolioState>) => run(async () => {
    const next = await operation()
    setState(next)
    return next
  })

  return <PortfolioContext.Provider value={{
    hiddenBalances, state, loading, error, notice, notify, dismiss, reload,
    saveAsset: (asset: AssetInput) => update(() => window.capital.saveAsset(asset)),
    updateBalances: changes => update(() => window.capital.updateBalances(changes)),
    saveGoals: goals => update(() => window.capital.saveGoals(goals)),
    deleteAsset: id => update(() => window.capital.deleteAsset(id)),
    saveLiability: (item: LiabilityInput) => update(() => window.capital.saveLiability(item)),
    deleteLiability: id => update(() => window.capital.deleteLiability(id)),
    payLiability: (id, amount) => update(() => window.capital.payLiability(id, { amount })),
    refreshRates: () => update(() => window.capital.refreshRates()),
    setExternalRequests: enabled => update(() => window.capital.setExternalRequests(enabled)),
    exportJson: () => run(() => window.capital.exportJson()),
    importJson: () => run(async () => { const result = await window.capital.importJson(); if (result.state) setState(result.state); return result }),
    exportCsv: () => run(() => window.capital.exportCsv()),
    backup: () => run(() => window.capital.backup()),
    reset: demo => update(() => window.capital.reset(demo)),
  }}>{children}</PortfolioContext.Provider>
}
