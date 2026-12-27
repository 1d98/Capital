import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, CircleAlert, Info, X } from 'lucide-react'
import type { Notice } from '../portfolio-context'

export function Toast({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const { t } = useTranslation()
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const { kind, message } = notice
  const Icon = kind === 'success' ? Check : kind === 'error' ? CircleAlert : Info

  useEffect(() => {
    if (kind !== 'success' || hovered || focused) return
    const timer = window.setTimeout(onClose, 3000)
    return () => window.clearTimeout(timer)
  }, [notice, kind, hovered, focused, onClose])

  return <div className="toast" data-kind={kind}
    onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
    <span aria-hidden="true"><Icon size={16} strokeWidth={2.25} /></span>
    <div role={kind === 'error' ? 'alert' : 'status'}>{message}</div>
    <button type="button" onClick={onClose} aria-label={t('common.close')}><X size={16} /></button>
  </div>
}
