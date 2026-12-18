import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SEO from '../components/SEO'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Navbar, Footer } from '../components/layout'
import { useAuth } from '../context/AuthContext'
import { usePlan } from '../context/PlanContext'
import { paymentService } from '../services/payment'
import PlanFields from '../components/shared/PlanFields'
import { PRICES, formatPrice, planIdFor, type BillingCycle } from '../lib/pricing'
import { useCurrency } from '../hooks/useCurrency'

const capabilityRows = [
  { feature: 'Browser tools: Merge PDF, Split PDF, JPG to PDF, CSV to Excel, Merge Excel', free: 'Unlimited, no account', pro: 'Unlimited' },
  { feature: 'Server tools: PDF to Excel, bank statements, invoices, OCR, Office files', free: '5 conversions (3 a day without an account)', pro: 'Unlimited' },
  { feature: 'Scanned PDF OCR', free: 'Basic', pro: 'Advanced' },
  { feature: 'Pages per file', free: 'Up to 5', pro: 'Up to 15' },
  { feature: 'File size limit', free: '5 MB', pro: '50 MB' },
  { feature: 'Excel formatting', free: 'Borders and wrap text', pro: 'Borders and wrap text' },
  { feature: 'Conversion history', free: 'Limited', pro: 'Full history' },
  { feature: 'Support', free: 'Community', pro: 'Priority email' },
]

const reveal = {
  hide: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
}

const faqs = [
  {
    question: 'Can I start without paying?',
    answer: 'Yes. The browser tools are free for good, and the Free plan gives you five conversions on the server tools so you can test real documents before upgrading.',
  },
  {
    question: 'Which tools are free without a plan?',
    answer: 'Merge PDF, Split PDF, JPG to PDF, CSV to Excel and Merge Excel run in your browser, so they are free for good with no limit and no account. The plans only apply to the tools that run on our servers.',
  },
  {
    question: 'What changes when I upgrade?',
    answer: 'Pro unlocks unlimited conversions, larger files, advanced OCR, conversion history, and priority support.',
  },
  {
    question: 'Can I switch billing cycles?',
    answer: 'Choose monthly or yearly when you buy. To switch, cancel from your dashboard and buy the other cycle once the current period ends, so you never pay for two plans at once.',
  },
  {
    question: 'What does it cost to convert about 50 files a month?',
    answer: 'The Free plan covers five conversions in total, so regular monthly work needs Pro: ₹499 a month, or ₹3,599 a year (about ₹300 a month), with no limit on the number of files. In US dollars it is $7 a month or $50 a year.',
  },
  {
    question: 'Is it worth paying, or are free converters good enough?',
    answer: 'For a clean digital PDF now and then, the free conversions may be all you need. Pro pays off when you convert every month, need scanned pages read with the more accurate OCR, or have files over 5 pages or 5 MB.',
  },
  {
    question: 'Is there a plan for an accounting firm?',
    answer: 'Pro is per account, so each person who converts regularly needs their own. The browser tools are free for everyone with no account, and anyone can use the free conversions before deciding.',
  },
  {
    question: 'I bought Pro in the ExcelFromPDF Android app. Where do I manage it?',
    answer: 'In the Play Store, where it was bought; your Pro works on the website too. A plan bought on the website is managed from your dashboard here. One plan covers both, so there is no need to buy twice.',
  },
  {
    question: 'Can I pay from outside India?',
    answer: 'Yes. Choose US dollars above the plans and pay with a credit or debit card issued anywhere in the world. Prices in rupees are for payments from India, which can also use UPI, netbanking and wallets.',
  },
  {
    question: 'Are my files kept forever?',
    answer: 'No. Uploaded and converted files are removed within 24 hours after processing.',
  },
]

const PricingPage = () => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('yearly')
  const [currency, setCurrency] = useCurrency()
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null)
  const navigate = useNavigate()
  const { user } = useAuth()
  const { upgradePlan, isPro } = usePlan()

  const selectedPlanId = planIdFor(billingCycle, currency)
  const isProLoading = loadingPlan === selectedPlanId

  const handlePlanSelect = async (planId: 'free' | 'pro', cycle: BillingCycle) => {
    if (planId === 'free') {
      navigate(user ? '/dashboard' : '/signup')
      return
    }

    const fullPlanId = planIdFor(cycle, currency)

    if (!user) {
      navigate('/login', {
        state: {
          from: '/pricing',
          planId: fullPlanId,
          billingCycle: cycle,
        },
      })
      return
    }

    // One live plan per account; the server refuses a second one too.
    if (isPro) {
      toast('You already have Pro. Your dashboard shows where to manage it.')
      navigate('/dashboard')
      return
    }

    setLoadingPlan(fullPlanId)

    try {
      const orderResponse = await paymentService.createOrder(fullPlanId, user.email, user.name || null, user.id)
      if (!orderResponse.success) throw new Error('Failed to create order')

      await paymentService.openPaymentModal(
        {
          ...orderResponse.order,
          key_id: orderResponse.order?.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
          email: user.email,
          name: user.name || user.email,
        },
        async (response) => {
          try {
            const verifyPayload: Record<string, unknown> = {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan_id: fullPlanId,
              user_email: user.email,
              user_id: user.id,
            }

            if (response.razorpay_subscription_id) {
              verifyPayload.razorpay_subscription_id = response.razorpay_subscription_id
              verifyPayload.payment_type = 'subscription'
            } else {
              verifyPayload.razorpay_order_id = response.razorpay_order_id
              verifyPayload.payment_type = 'one_time'
            }

            const verificationResponse = await paymentService.verifyPayment(verifyPayload)
            if (verificationResponse.success) {
              upgradePlan('pro', {
                plan: 'pro',
                planId: fullPlanId,
                subscriptionId: (response.razorpay_subscription_id as string) ?? null,
                subscriptionStatus: 'active',
                renewalDate: verificationResponse.renewal_date ?? null,
              })
              toast.success('Payment successful! Your plan has been upgraded.')
              navigate('/dashboard')
            }
          } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Payment verification failed')
          } finally {
            setLoadingPlan(null)
          }
        },
        (error: Error) => {
          toast.error(error.message || 'Payment cancelled')
          setLoadingPlan(null)
        }
      )
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to initiate payment')
      setLoadingPlan(null)
    }
  }

  const faqSchema = {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  }

  return (
    <div className="page-shell">
      <SEO
        title="Pricing — ExcelFromPDF PDF to Excel Converter"
        description="Start free with 5 conversions. Upgrade to Pro for unlimited PDF to Excel conversions, priority processing, and more."
        canonical="/pricing"
        schema={faqSchema}
      />
      <Navbar />

      <main>
        <motion.section
          className="page-title"
          aria-labelledby="pricing-title"
          initial="hide"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.08 } } }}
        >
          <motion.h1 id="pricing-title" className="t-display" style={{ maxWidth: '12ch' }} variants={reveal}>
            Two plans. That's it.
          </motion.h1>
          <motion.p variants={reveal}>
            No card for Free. Pro is {formatPrice(PRICES[currency].monthly, currency)} a month, or {formatPrice(PRICES[currency].yearly, currency)} a year, and you can cancel any time.
          </motion.p>
        </motion.section>

        <motion.section
          className="plans"
          style={{ marginTop: 0 }}
          aria-label="Plans"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        >
          <PlanFields
            cycle={billingCycle}
            onCycle={setBillingCycle}
            currency={currency}
            onCurrency={setCurrency}
            onFree={() => handlePlanSelect('free', billingCycle)}
            onPro={() => handlePlanSelect('pro', billingCycle)}
            proLoading={isProLoading}
            freeLabel={user ? 'Go to dashboard' : 'Start free'}
            proLabel="Upgrade to Pro"
            headingLevel="h2"
          />
        </motion.section>

        <section className="compare" aria-labelledby="compare-title">
          <h2 id="compare-title" className="t-head">Side by side.</h2>
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">What you get</th>
                  <th scope="col">Free</th>
                  <th scope="col">Pro</th>
                </tr>
              </thead>
              <tbody>
                {capabilityRows.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row">{row.feature}</th>
                    <td>{row.free}</td>
                    <td>{row.pro}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="compare-note">
            Payments go through Razorpay over an encrypted connection. Files on either plan are deleted from our servers after 24 hours.
          </p>
        </section>

        <section className="answers" aria-labelledby="pricing-faq-title">
          <div className="answers-side">
            <h2 id="pricing-faq-title" className="t-head">Before you choose.</h2>
          </div>
          <div className="answers-list">
            {faqs.map((f) => (
              <div className="answers-item" key={f.question}>
                <h3>{f.question}</h3>
                <p>{f.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="closing on-field" aria-labelledby="pricing-closing-title">
          <div>
            <h2 id="pricing-closing-title" className="t-head">Choose a plan</h2>
            <p>Keep converting for free, or move to Pro when PDFs turn up every week.</p>
          </div>
          <div className="closing-actions">
            <motion.button type="button" whileTap={{ scale: 0.97 }} className="btn btn-lime" onClick={() => handlePlanSelect('pro', billingCycle)} disabled={isProLoading}>
              {isProLoading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null} Upgrade to Pro
            </motion.button>
            <button type="button" className="closing-link" style={{ background: 'none', border: 0, cursor: 'pointer', font: 'inherit', fontWeight: 600 }} onClick={() => navigate(user ? '/dashboard' : '/signup')}>
              Continue on Free
            </button>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}

export default PricingPage
