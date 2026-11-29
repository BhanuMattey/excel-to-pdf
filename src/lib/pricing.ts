// Pro plan prices, shared by the pages and the payment API so they can never disagree.
// Amounts are in whole currency units; Razorpay takes the smallest unit (paise, cents).

export const CURRENCIES = ['INR', 'USD'] as const
export type Currency = (typeof CURRENCIES)[number]
export type BillingCycle = 'monthly' | 'yearly'

export const PRICES: Record<Currency, Record<BillingCycle, number>> = {
  INR: { monthly: 499, yearly: 3599 },
  USD: { monthly: 7, yearly: 50 },
}

export const planIdFor = (cycle: BillingCycle, currency: Currency) => `pro_${cycle}_${currency}`

/** 'pro_yearly_USD' -> { cycle: 'yearly', currency: 'USD' }; null for anything else. */
export function parsePlanId(planId: string): { cycle: BillingCycle; currency: Currency } | null {
  const m = /^pro_(monthly|yearly)_(INR|USD)$/.exec(planId)
  return m ? { cycle: m[1] as BillingCycle, currency: m[2] as Currency } : null
}

export const minorUnits = (amount: number) => Math.round(amount * 100)

export function formatPrice(amount: number, currency: Currency) {
  const whole = Number.isInteger(amount)
  if (currency === 'INR') {
    return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
  }
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
}

export const yearlySaving = (currency: Currency) =>
  Math.round((1 - PRICES[currency].yearly / (PRICES[currency].monthly * 12)) * 100)

export const CURRENCY_LABEL: Record<Currency, string> = { INR: '₹ INR', USD: '$ USD' }
