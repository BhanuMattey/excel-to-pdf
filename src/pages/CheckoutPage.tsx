import { useState, useEffect } from 'react'
import Brand from '../components/layout/Brand'
import SEO from '../components/SEO'
import { useNavigate, useLocation, Link } from 'react-router-dom'
import { CreditCard, Lock, Check, Shield } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/reui/badge'
import { usePlan } from '../context/PlanContext'
import { useAuth } from '../context/AuthContext'
import { paymentService } from '../services/payment'
import toast from '../lib/toast'
import { PRICES, formatPrice, parsePlanId, planIdFor, yearlySaving } from '../lib/pricing'
import { useCurrency } from '../hooks/useCurrency'

const CheckoutPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const { upgradePlan, isPro } = usePlan()

  const planFromState = location.state?.plan || 'pro'
  const billingCycle = location.state?.billingCycle || 'monthly'

  const [loading, setLoading] = useState(false)
  const [processingPayment, setProcessingPayment] = useState(false)

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      toast.error('Please login to continue')
      navigate('/login', { state: { from: '/checkout', plan: planFromState, billingCycle } })
    }
  }, [user, navigate, planFromState, billingCycle])

  // The plan comes from the pricing page (planId carries cycle and currency);
  // opened directly, it falls back to monthly in the visitor's currency.
  const [detectedCurrency] = useCurrency()
  const fromState = parsePlanId(String(location.state?.planId ?? ''))
  const cycle = fromState?.cycle ?? (billingCycle === 'yearly' ? 'yearly' : 'monthly')
  const currency = fromState?.currency ?? detectedCurrency
  const paymentPlanId = planIdFor(cycle, currency)
  const price = formatPrice(PRICES[currency][cycle], currency)
  const currentPlan = {
    name: 'Pro Plan',
    billingCycle: cycle === 'yearly' ? `Billed yearly (save ${yearlySaving(currency)}%)` : 'Billed monthly',
    per: cycle === 'yearly' ? '/year' : '/month',
  }

  const handlePayment = async () => {
    if (!user) {
      toast.error('Please login to continue')
      navigate('/login')
      return
    }

    // One live plan per account; the server refuses a second one too.
    if (isPro) {
      toast('You already have Pro. Your dashboard shows where to manage it.')
      navigate('/dashboard')
      return
    }

    setLoading(true)
    setProcessingPayment(true)

    try {
      // Create order
      const orderResponse = await paymentService.createOrder(
        paymentPlanId,
        user.email,
        user.name || null,
        user.id
      )

      if (!orderResponse.success) {
        throw new Error('Failed to create order')
      }

      const orderDetails = {
        ...orderResponse.order,
        email: user.email,
        name: user.name || user.email,
      }

      // Open Razorpay payment modal
      await paymentService.openPaymentModal(
        orderDetails,
        async (response) => {
          // Payment successful
          try {
            setProcessingPayment(true)
            const verificationResponse = await paymentService.verifyPayment({
              ...(response.razorpay_subscription_id
                ? { razorpay_subscription_id: response.razorpay_subscription_id }
                : { razorpay_order_id: response.razorpay_order_id }),
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              plan_id: paymentPlanId,
              user_email: user.email,
              user_id: user.id
            })

            if (verificationResponse.success) {
              // Update plan in context (extract base plan name from planId)
              const basePlan = paymentPlanId.split('_')[0] as 'pro' | 'free'
              upgradePlan(basePlan, {
                plan: basePlan,
                planId: paymentPlanId,
                subscriptionId: (response.razorpay_subscription_id as string) ?? null,
                subscriptionStatus: 'active',
                renewalDate: verificationResponse.renewal_date ?? null,
              })
              
              toast.success('Payment successful! Your plan has been upgraded!')
              navigate('/dashboard')
            }
          } catch (error) {
            toast.error(error instanceof Error ? error.message : 'Payment verification failed')
            setProcessingPayment(false)
          }
        },
        (error: Error) => {
          toast.error(error.message || 'Payment cancelled')
          setLoading(false)
          setProcessingPayment(false)
        }
      )

      setLoading(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to initiate payment')
      setLoading(false)
      setProcessingPayment(false)
    }
  }

  const includedFeatures = [
    'Unlimited PDF to Excel conversions',
    'Scanned PDF conversion support',
    'Preserve original table formatting',
    'Ad-free experience & Priority support',
  ]

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO title="Checkout" description="Upgrade to ExcelFromPDF Pro." noindex />
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1080px] items-center justify-between px-4 py-3 sm:px-8">
          <Link to="/" aria-label="ExcelfromPDF home"><Brand size={48} /></Link>
          <p className="flex items-center gap-2 text-sm font-medium text-gray-500">
            <Lock className="size-4" aria-hidden="true" /> Secure checkout
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1080px] gap-8 px-4 py-10 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:py-16">
        <section className="lg:col-span-7" aria-labelledby="checkout-title">
          <h1 id="checkout-title" className="t-title mb-2">Complete your purchase</h1>
          <p className="mb-8 text-base text-gray-500">Unlimited PDF to Excel conversions start as soon as the payment goes through.</p>

          <Card className="gap-0 py-0">
            <CardContent className="flex flex-wrap items-end justify-between gap-4 p-6">
              <div>
                <p className="text-base font-semibold text-foreground">{currentPlan.name}</p>
                <p className="mt-1 text-sm text-gray-500">{currentPlan.billingCycle}</p>
              </div>
              <p className="tabular-nums">
                <span className="text-4xl font-semibold tracking-tight text-foreground">{price}</span>
                <span className="ml-1 text-base text-gray-500">{currentPlan.per}</span>
              </p>
            </CardContent>
            <Separator />
            <CardContent className="p-6">
              <h2 className="mb-3 text-sm font-medium text-foreground">Payment method</h2>
              <div className="flex items-center gap-3 rounded-lg border border-primary bg-[var(--accent-soft)] p-4">
                <CreditCard className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">Razorpay</p>
                  <p className="text-sm text-gray-500">{currency === 'INR' ? 'Card, UPI, wallet and more' : 'International credit or debit card, charged in US dollars'}</p>
                </div>
                <Badge variant="success-light" size="xl" radius="full" className="gap-1 px-2.5">
                  <Check aria-hidden="true" /> Selected
                </Badge>
              </div>
            </CardContent>
            <Separator />
            <CardContent className="grid gap-3 p-6">
              <Button size="lg" onClick={handlePayment} disabled={processingPayment} aria-busy={processingPayment} className="w-full">
                {processingPayment ? <><Spinner aria-hidden="true" /> Processing</> : <>Pay {price}</>}
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-sm text-gray-500">
                <Shield className="size-4" aria-hidden="true" /> Paid securely through Razorpay, over an encrypted connection
              </p>
            </CardContent>
          </Card>
        </section>

        <aside className="lg:col-span-5" aria-labelledby="summary-title">
          <Card className="gap-0 py-0 lg:sticky lg:top-8">
            <CardHeader className="p-6 pb-4">
              <CardTitle id="summary-title" className="text-lg font-semibold">Order summary</CardTitle>
            </CardHeader>
            <CardContent className="px-6 pb-6">
              <dl className="grid gap-3 text-base tabular-nums">
                <div className="flex justify-between gap-4">
                  <dt>
                    <span className="block font-medium text-foreground">{currentPlan.name}</span>
                    <span className="text-sm text-gray-500">{currentPlan.billingCycle}</span>
                  </dt>
                  <dd className="font-medium text-foreground">{price}</dd>
                </div>
                <div className="flex justify-between gap-4 text-gray-500">
                  <dt>Taxes</dt>
                  <dd>Included</dd>
                </div>
                <Separator className="my-1" />
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="font-medium text-foreground">Total due today</dt>
                  <dd className="text-2xl font-semibold text-foreground">{price}</dd>
                </div>
              </dl>
            </CardContent>
            <Separator />
            <CardContent className="p-6">
              <h3 className="mb-3 text-sm font-medium text-foreground">What Pro includes</h3>
              <ul className="grid gap-2.5">
                {includedFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-base text-foreground">
                    <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
            <Separator />
            <CardContent className="grid gap-2 p-6 text-sm text-gray-500">
              <p className="flex items-center gap-1.5"><Shield className="size-4" aria-hidden="true" /> 30-day money-back guarantee</p>
              <p>Need help? <Link to="/contact" className="font-medium text-primary hover:underline">Contact support</Link></p>
            </CardContent>
          </Card>
        </aside>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1080px] flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-gray-500 sm:px-8 md:flex-row">
          <p>© {new Date().getFullYear()} ExcelfromPDF</p>
          <nav aria-label="Legal" className="flex gap-6">
            <Link to="/terms" className="hover:text-foreground">Terms</Link>
            <Link to="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link to="/contact" className="hover:text-foreground">Contact</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

export default CheckoutPage
