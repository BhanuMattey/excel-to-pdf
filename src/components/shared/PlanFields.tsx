import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { ToggleGroup } from 'radix-ui'
import { Spinner } from '@/components/ui/spinner'
import { CURRENCIES, CURRENCY_LABEL, PRICES, formatPrice, yearlySaving, type BillingCycle, type Currency } from '../../lib/pricing'

export type { BillingCycle, Currency }

const ease = [0.16, 1, 0.3, 1] as const

interface Props {
  cycle: BillingCycle
  onCycle: (c: BillingCycle) => void
  currency: Currency
  onCurrency: (c: Currency) => void
  onFree: () => void
  onPro: () => void
  proLoading?: boolean
  freeLabel?: string
  proLabel?: string
  headingLevel?: 'h2' | 'h3'
}

// Currency and billing switches are Radix toggle groups: real radio semantics and arrow keys,
// styled by .seg in site.css.
// Two plans as two fields of colour meeting at a hard edge. The wider one is Pro.
const PlanFields = ({ cycle, onCycle, currency, onCurrency, onFree, onPro, proLoading = false, freeLabel = 'Start free', proLabel = 'Go Pro', headingLevel = 'h3' }: Props) => {
  const H = headingLevel
  const saving = yearlySaving(currency)
  const prices = PRICES[currency]
  const price = (n: number) => formatPrice(n, currency)
  return (
    <div className="plan-wrap">
    <div className="plan-currency">
      <span id="plan-currency-label">Prices in</span>
      <ToggleGroup.Root
        type="single"
        value={currency}
        onValueChange={(value) => { if (value) onCurrency(value as Currency) }}
        aria-labelledby="plan-currency-label"
        className="seg seg-small"
      >
        {CURRENCIES.map((c) => (
          <ToggleGroup.Item key={c} value={c}>
            {currency === c && <motion.span layoutId="currency-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
            <span>{CURRENCY_LABEL[c]}</span>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
    <div className="plan-fields">
      <div className="plan-field is-free">
        <div>
          <H className="t-head">Free</H>
          <p className="plan-for">For trying it on the documents you have this week.</p>
          <p className="plan-includes t-body">
            Five conversions with a free account (three without one), files up to 5 pages and 5 MB,
            standard table extraction and basic OCR for scans. The five browser tools have no limit at all.
          </p>
        </div>
        <div className="plan-bottom">
          <div>
            <div className="plan-price"><span className="amount">{price(0)}</span><span className="per">for good</span></div>
            <p className="plan-note">No card needed.</p>
          </div>
          <motion.button type="button" whileTap={{ scale: 0.97 }} className="btn btn-ink" onClick={onFree}>
            {freeLabel}
          </motion.button>
        </div>
      </div>

      <div className="plan-field is-pro on-field">
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <H className="t-head">Pro</H>
            <ToggleGroup.Root
              type="single"
              value={cycle}
              onValueChange={(value) => { if (value) onCycle(value as BillingCycle) }}
              aria-label="Billing"
              className="seg"
            >
              {(['monthly', 'yearly'] as const).map((c) => (
                <ToggleGroup.Item key={c} value={c}>
                  {cycle === c && <motion.span layoutId="billing-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
                  <span>{c === 'monthly' ? 'Monthly' : `Yearly, save ${saving}%`}</span>
                </ToggleGroup.Item>
              ))}
            </ToggleGroup.Root>
          </div>
          <p className="plan-for">For anyone who turns PDFs into spreadsheets every week.</p>
          <p className="plan-includes t-body">
            <strong>Unlimited conversions</strong>, files up to <strong>15 pages and 50 MB</strong>, advanced OCR for
            scanned documents, merged cells and headers kept, your full conversion history with invoices, and
            priority email support, on every server tool. Cancel any time from your dashboard.
          </p>
        </div>
        <div className="plan-bottom">
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={cycle + currency}
                className="plan-price"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease } }}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.18 } }}
              >
                <span className="amount">{price(prices[cycle])}</span>
                <span className="per">{cycle === 'monthly' ? 'a month' : 'a year'}</span>
              </motion.div>
            </AnimatePresence>
            <p className="plan-note">
              {cycle === 'yearly' ? `That is ${price(currency === 'INR' ? Math.round(prices.yearly / 12) : Math.round(prices.yearly / 12 * 100) / 100)} a month. ` : ''}
              {currency === 'INR' ? 'Paid securely through Razorpay.' : 'Charged in US dollars by card, through Razorpay.'}
            </p>
          </div>
          <motion.button type="button" whileTap={{ scale: 0.97 }} className="btn btn-lime" onClick={onPro} disabled={proLoading}>
            {proLoading ? <><Spinner className="size-[18px]" aria-hidden="true" /> Opening checkout</> : <>{proLabel} <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></>}
          </motion.button>
        </div>
      </div>
    </div>
    </div>
  )
}

export default PlanFields
