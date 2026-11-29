import { useCallback, useEffect, useState } from 'react'
import type { Currency } from '../lib/pricing'

const KEY = 'efp-currency'

// Visitors in India see rupees; everyone else sees US dollars. A choice made with
// the currency switch is remembered. Detection runs after mount, so the
// prerendered page (rupees) and the first client render match.
function detectCurrency(): Currency {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'INR' || saved === 'USD') return saved
  } catch { /* storage blocked */ }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'INR'
    if (tz) return 'USD'
  } catch { /* no Intl */ }
  const langs = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : []
  return langs.some((l) => /-IN$/i.test(l)) ? 'INR' : 'USD'
}

export function useCurrency() {
  const [currency, setState] = useState<Currency>('INR')
  useEffect(() => { setState(detectCurrency()) }, [])
  const setCurrency = useCallback((c: Currency) => {
    setState(c)
    try { localStorage.setItem(KEY, c) } catch { /* storage blocked */ }
  }, [])
  return [currency, setCurrency] as const
}
