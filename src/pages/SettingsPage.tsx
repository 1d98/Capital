import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Moon, RotateCcw, Save, Sun } from 'lucide-react'
import { useSettings } from '../useSettings'
import { usePortfolio } from '../usePortfolio'
import { SectionTitle } from '../components/UI'
import { LegalSection } from '../components/LegalSection'
import type { Currency } from '../types'

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`settings-switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}><span /></button>
}

function SettingRow({ title, description, control }: { title: string; description: string; control: ReactNode }) {
  return <div className="setting-row"><div className="setting-row-copy"><div><strong>{title}</strong><p>{description}</p></div></div>{control}</div>
}

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  const settings = useSettings()
  const { state, setExternalRequests } = usePortfolio()
  const [draftName, setDraftName] = useState(settings.name)
  const [saved, setSaved] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const languages = [{ code: 'ru', label: 'Русский', short: 'RU' }, { code: 'en', label: 'English', short: 'EN' }, { code: 'be', label: 'Беларуская', short: 'BE' }]
  const saveProfile = (event: FormEvent) => {
    event.preventDefault()
    if (!draftName.trim()) return
    settings.setName(draftName.trim())
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }
  const reset = () => {
    settings.resetSettings()
    setDraftName('Алексей')
    setResetDone(true)
    window.setTimeout(() => setResetDone(false), 2500)
  }

  return <>
    <header className="page-header"><div><div className="eyebrow">{t('settings.eyebrow')}</div><h1>{t('settings.title')}</h1><p>{t('settings.localNote')}</p></div></header>
    <div className="settings-layout">
      <div>
        <section className="settings-card">
          <SectionTitle title={t('settings.language')} subtitle={t('settings.languageHint')} />
          <div className="language-options">{languages.map(language => <button key={language.code} aria-pressed={i18n.language === language.code} onClick={() => i18n.changeLanguage(language.code)}><span>{language.short}</span> <strong>{language.label}</strong>{i18n.language === language.code && <Check size={16} />}</button>)}</div>
          <div className="base-currency-field"><label htmlFor="base-currency">{t('settings.baseCurrency')}</label><select id="base-currency" value={settings.baseCurrency} onChange={event => settings.setBaseCurrency(event.target.value as Currency)}>{['BYN','USD','EUR','RUB','CNY','PLN'].map(item => <option key={item}>{item}</option>)}</select><p>{t('settings.baseCurrencyHint')}</p></div>
        </section>
        <section className="settings-card">
          <SectionTitle title={t('settings.profile')} subtitle={t('settings.profileHint')} />
          <form className="profile-form" onSubmit={saveProfile}><label htmlFor="display-name">{t('settings.displayName')}</label><div><input id="display-name" value={draftName} onChange={event => { setDraftName(event.target.value); setSaved(false) }} placeholder={t('settings.namePlaceholder')} maxLength={30} required /><button className="primary-button" type="submit" disabled={!draftName.trim()}>{saved ? <Check size={16} /> : <Save size={16} />}{saved ? t('common.saved') : t('common.save')}</button></div></form>
        </section>
      </div>
      <div>
        <section className="settings-card">
          <SectionTitle title={t('settings.appearance')} subtitle={t('settings.appearanceHint')} />
          <div className="theme-options">
            {(['light', 'dark'] as const).map(theme => <button key={theme} aria-pressed={settings.theme === theme} onClick={() => settings.setTheme(theme)}>
              {theme === 'light' ? <Sun size={17} /> : <Moon size={17} />}
              {t(`settings.${theme}`)}
              {settings.theme === theme && <Check size={16} />}
            </button>)}
          </div>
        </section>
        <section className="settings-card">
          <SectionTitle title={t('settings.interface')} subtitle={t('settings.interfaceHint')} />
          <SettingRow title={t('settings.hideBalances')} description={t('settings.hideBalancesHint')} control={<Toggle checked={settings.hiddenBalances} onChange={settings.toggleBalances} label={t('settings.hideBalances')} />} />
          <SettingRow title={t('settings.compact')} description={t('settings.compactHint')} control={<Toggle checked={settings.compact} onChange={settings.setCompact} label={t('settings.compact')} />} />
          <SettingRow title={t('settings.paymentNotifications')} description={t('settings.paymentNotificationsHint')} control={<Toggle checked={settings.paymentNotifications} onChange={settings.setPaymentNotifications} label={t('settings.paymentNotifications')} />} />
          <SettingRow title={t('settings.rateNotifications')} description={t('settings.rateNotificationsHint')} control={<Toggle checked={settings.rateNotifications} onChange={settings.setRateNotifications} label={t('settings.rateNotifications')} />} />
          <SettingRow title={t('settings.externalRequests')} description={t('settings.externalRequestsHint')} control={<Toggle checked={state?.externalRequests ?? true} onChange={value => { void setExternalRequests(value).catch(() => undefined) }} label={t('settings.externalRequests')} />} />
        </section>
      </div>
    </div>
    <LegalSection />
    <section className="settings-reset"><div><strong>{t('settings.reset')}</strong><p>{resetDone ? t('settings.resetDone') : t('settings.localNote')}</p></div><button className="secondary-button" onClick={reset}><RotateCcw size={15} />{t('settings.reset')}</button></section>
  </>
}
