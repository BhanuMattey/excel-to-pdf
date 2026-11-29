import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Loader2 } from 'lucide-react'

export const PRICES = { monthly: 499, yearly: 3599 } as const
export type BillingCycle = keyof typeof PRICES

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
const ease = [0.16, 1, 0.3, 1] as const

interface Props {
  cycle: BillingCycle
  onCycle: (c: BillingCycle) => void
  onFree: () => void
  onPro: () => void
  proLoading?: boolean
  freeLabel?: string
  proLabel?: string
  headingLevel?: 'h2' | 'h3'
}

// Two plans as two fields of colour meeting at a hard edge. The wider one is Pro.
const PlanFields = ({ cycle, onCycle, onFree, onPro, proLoading = false, freeLabel = 'Start free', proLabel = 'Go Pro', headingLevel = 'h3' }: Props) => {
  const H = headingLevel
  const saving = Math.round((1 - PRICES.yearly / (PRICES.monthly * 12)) * 100)
  return (
    <div className="plan-fields">
      <div className="plan-field is-free">
        <div>
          <H className="t-head">Free</H>
          <p className="plan-for">For trying it on the documents you have this week.</p>
          <p className="plan-includes t-body">
            Five conversions with a free account (three without one), files up to 5 pages and 5 MB,
            standard table extraction and basic OCR for scans.
          </p>
        </div>
        <div className="plan-bottom">
          <div>
            <div className="plan-price"><span className="amount">₹0</span><span className="per">for good</span></div>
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
            <div role="radiogroup" aria-label="Billing" className="seg">
              {(['monthly', 'yearly'] as const).map((c) => (
                <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => onCycle(c)}>
                  {cycle === c && <motion.span layoutId="billing-pill" className="seg-pill" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
                  <span>{c === 'monthly' ? 'Monthly' : `Yearly, save ${saving}%`}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="plan-for">For anyone who turns PDFs into spreadsheets every week.</p>
          <p className="plan-includes t-body">
            <strong>Unlimited conversions</strong>, files up to <strong>15 pages and 50 MB</strong>, advanced OCR for
            scanned documents, merged cells and headers kept, your full conversion history with invoices, and
            priority email support. Cancel any time from your dashboard.
          </p>
        </div>
        <div className="plan-bottom">
          <div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={cycle}
                className="plan-price"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease } }}
                exit={{ opacity: 0, y: -12, transition: { duration: 0.18 } }}
              >
                <span className="amount">{rupees(PRICES[cycle])}</span>
                <span className="per">{cycle === 'monthly' ? 'a month' : 'a year'}</span>
              </motion.div>
            </AnimatePresence>
            <p className="plan-note">
              {cycle === 'yearly' ? `That is ${rupees(Math.round(PRICES.yearly / 12))} a month. ` : ''}Paid securely through Razorpay.
            </p>
          </div>
          <motion.button type="button" whileTap={{ scale: 0.97 }} className="btn btn-lime" onClick={onPro} disabled={proLoading}>
            {proLoading ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" /> Opening checkout</> : <>{proLabel} <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></>}
          </motion.button>
        </div>
      </div>
    </div>
  )
}

export default PlanFields
