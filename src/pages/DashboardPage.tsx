import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Download, Loader2 } from 'lucide-react'
import { Navbar, Footer } from '../components/layout'
import { UsageStats, ConversionHistory } from '../components/dashboard'
import { UploadBox } from '../components/upload'
import { useAuth } from '../context/AuthContext'
import { usePlan } from '../context/PlanContext'
import { profileService } from '../services/db'
import { paymentService } from '../services/payment'
import toast from 'react-hot-toast'

type Tab = 'dashboard' | 'profile'

interface PaymentRecord {
  id: string
  plan_id: string
  amount: number
  display_amount: number | null
  currency: string
  status: string
  payment_type: string
  razorpay_payment_id: string | null
  razorpay_subscription_id: string | null
  created_at: string | null
  updated_at: string | null
}

function formatCurrency(displayAmount: number | null, amount: number, currency: string) {
  const value = displayAmount ?? amount / 100
  if (currency === 'INR') return `₹${value.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function planLabel(planId: string | null) {
  if (!planId) return 'Free'
  if (planId.includes('yearly')) return 'Professional (Yearly)'
  if (planId.includes('monthly')) return 'Professional (Monthly)'
  return 'Professional'
}

function printInvoice(payment: PaymentRecord, userName: string, userEmail: string) {
  const amount = formatCurrency(payment.display_amount, payment.amount, payment.currency)
  const date = formatDate(payment.created_at)
  const plan = planLabel(payment.plan_id)
  const invoiceNo = `INV-${payment.id.slice(-8).toUpperCase()}`

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Invoice ${invoiceNo} — ExcelFromPDF</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0c0e0d; background: #fff; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; }
    .brand { font-size: 22px; font-weight: 700; color: #17603f; }
    .brand span { display: block; font-size: 11px; font-weight: 400; color: #55534d; margin-top: 2px; }
    .inv-meta { text-align: right; font-size: 13px; color: #55534d; }
    .inv-meta strong { display: block; font-size: 18px; font-weight: 700; color: #0c0e0d; }
    .divider { border: none; border-top: 1px solid #d6d3cc; margin: 24px 0; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 32px; }
    .section-label { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #5e5a53; margin-bottom: 8px; }
    .section-value { font-size: 14px; color: #3b3935; line-height: 1.7; }
    table { width: 100%; font-variant-numeric: tabular-nums; border-collapse: collapse; margin-top: 8px; }
    th { text-align: left; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: #5e5a53; padding: 8px 12px; border-bottom: 2px solid #d6d3cc; }
    td { padding: 14px 12px; font-size: 14px; color: #3b3935; border-bottom: 1px solid #ebeae6; }
    .total-row td { font-weight: 700; font-size: 16px; color: #17603f; border-bottom: none; border-top: 2px solid #d6d3cc; }
    .badge { display: inline-block; background: #eef5ef; color: #17603f; border: 1px solid #b9d8c0; border-radius: 99px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
    .footer { margin-top: 48px; text-align: center; font-size: 12px; color: #5e5a53; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">ExcelFromPDF<span>support@excelfrompdf.com</span></div>
    <div class="inv-meta">
      <strong>${invoiceNo}</strong>
      Issued: ${date}
    </div>
  </div>
  <hr class="divider" />
  <div class="grid">
    <div>
      <div class="section-label">Billed To</div>
      <div class="section-value"><strong>${userName}</strong><br />${userEmail}</div>
    </div>
    <div>
      <div class="section-label">Payment Method</div>
      <div class="section-value">Razorpay${payment.payment_type === 'subscription' ? ' (Subscription)' : ''}<br />
        ${payment.razorpay_payment_id ? `Ref: ${payment.razorpay_payment_id}` : ''}
      </div>
    </div>
  </div>
  <table>
    <thead><tr><th>Description</th><th>Billing</th><th>Status</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>
      <tr>
        <td>${plan}</td>
        <td>${payment.plan_id?.includes('yearly') ? 'Annual' : 'Monthly'}</td>
        <td><span class="badge">Paid</span></td>
        <td style="text-align:right">${amount}</td>
      </tr>
    </tbody>
    <tfoot>
      <tr class="total-row"><td colspan="3">Total</td><td style="text-align:right">${amount}</td></tr>
    </tfoot>
  </table>
  <div class="footer">Thank you for using ExcelFromPDF. This is a computer-generated invoice.</div>
</body>
</html>`

  const win = window.open('', '_blank', 'width=800,height=600')
  if (!win) { toast.error('Please allow popups to download invoices'); return }
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => { win.print() }, 400)
}

const DashboardPage = () => {
  const { user, signOut, isPro } = useAuth()
  const { planProfile, refreshPlan } = usePlan()
  const navigate = useNavigate()
  const location = useLocation()

  // Read tab from URL hash: #profile → profile, else dashboard
  const hashTab = location.hash === '#profile' ? 'profile' : 'dashboard'
  const [activeTab, setActiveTab] = useState<Tab>(hashTab)

  useEffect(() => {
    setActiveTab(location.hash === '#profile' ? 'profile' : 'dashboard')
  }, [location.hash])

  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [loadingPayments, setLoadingPayments] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [showCancelConfirm, setShowCancelConfirm] = useState(false)

  const displayName = user?.name || user?.email?.split('@')[0] || 'User'
  const renewalDate = planProfile?.renewalDate ? formatDate(planProfile.renewalDate) : null
  const isCancelled = planProfile?.subscriptionStatus === 'cancelled'
  // Pro bought in the ExcelFromPDF Android app is billed and cancelled through Google Play.
  const isPlayPlan = !!planProfile?.planId?.startsWith('play_')

  const loadPayments = useCallback(async () => {
    if (!user?.id || !user?.email) return
    setLoadingPayments(true)
    try {
      const data = await profileService.getPayments(user.id, user.email)
      setPayments(data.filter(p => p.status === 'paid'))
    } catch {
      // non-fatal
    } finally {
      setLoadingPayments(false)
    }
  }, [user?.id, user?.email])

  // Load payments when switching to profile tab
  useEffect(() => {
    if (activeTab === 'profile') loadPayments()
  }, [activeTab, loadPayments])

  const handleCancelSubscription = async () => {
    if (!user?.id || !user?.email || !planProfile?.subscriptionId) return
    setCancelling(true)
    try {
      await paymentService.cancelSubscription(planProfile.subscriptionId, user.id, user.email)
      await refreshPlan()
      toast.success('Subscription cancelled. Access continues until end of billing period.')
      setShowCancelConfirm(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Cancellation failed')
    } finally {
      setCancelling(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/')
  }

  const switchTab = (tab: Tab) => {
    setActiveTab(tab)
    navigate(tab === 'profile' ? '/dashboard#profile' : '/dashboard', { replace: true })
  }

  const planName = isPro ? planLabel(planProfile?.planId ?? null) : 'Free'

  return (
    <div className="page-shell">
      <Navbar />
      <main className="flex-grow">
        <div className="dash">
          <header className="dash-head">
            <div>
              <p className="dash-kicker">Dashboard</p>
              <h1 className="t-title">{displayName}</h1>
              <p className="dash-meta">
                {user?.email} · <strong>{isPro ? 'Pro' : 'Free'}</strong> plan
              </p>
            </div>
            {!isPro && (
              <Link to="/pricing" className="btn btn-accent btn-small">
                Upgrade to Pro <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
            )}
          </header>

          <div className="dash-body">
            <aside className="dash-nav" aria-label="Dashboard sections">
              <ul>
                <li>
                  <button type="button" className="dash-nav-item" aria-current={activeTab === 'dashboard' ? 'page' : undefined} onClick={() => switchTab('dashboard')}>
                    Convert and history
                  </button>
                </li>
                <li>
                  <button type="button" className="dash-nav-item" aria-current={activeTab === 'profile' ? 'page' : undefined} onClick={() => switchTab('profile')}>
                    Plan and billing
                  </button>
                </li>
                <li>
                  <Link to="/pricing" className="dash-nav-item">Pricing</Link>
                </li>
              </ul>
              <hr className="dash-nav-sep" />
              <button type="button" className="dash-nav-item" onClick={handleSignOut}>Sign out</button>
              <p className="dash-note">Files are sent over HTTPS and deleted from our servers 24 hours after conversion.</p>
            </aside>

            <div className="dash-tabs" role="navigation" aria-label="Dashboard sections">
              <button type="button" aria-current={activeTab === 'dashboard' ? 'page' : undefined} onClick={() => switchTab('dashboard')}>Convert</button>
              <button type="button" aria-current={activeTab === 'profile' ? 'page' : undefined} onClick={() => switchTab('profile')}>Plan and billing</button>
            </div>

            <div className="dash-main">
              {activeTab === 'dashboard' && (
                <>
                  <UsageStats />

                  <section aria-labelledby="convert-title">
                    <div className="dash-section-head">
                      <div>
                        <h2 id="convert-title" className="dash-h2">Convert a PDF</h2>
                        <p className="dash-sub">Drop a PDF and download an Excel workbook.</p>
                      </div>
                    </div>
                    <UploadBox />
                  </section>

                  <section aria-labelledby="history-title">
                    <div className="dash-section-head">
                      <div>
                        <h2 id="history-title" className="dash-h2">Your conversions</h2>
                        <p className="dash-sub">Downloads stay available for 24 hours.</p>
                      </div>
                    </div>
                    <ConversionHistory />
                  </section>
                </>
              )}

              {activeTab === 'profile' && (
                <>
                  <section aria-labelledby="plan-title">
                    <div className="dash-section-head">
                      <h2 id="plan-title" className="dash-h2">Your plan</h2>
                    </div>
                    <dl className="dash-facts">
                      <dt>Plan</dt>
                      <dd>{planName}</dd>
                      {isPro && renewalDate && (
                        <>
                          <dt>{isCancelled ? 'Pro until' : 'Renews on'}</dt>
                          <dd className="num">{renewalDate}</dd>
                        </>
                      )}
                      {isPro && planProfile?.subscriptionId && (
                        <>
                          <dt>Subscription</dt>
                          <dd className="num">{planProfile.subscriptionId}</dd>
                        </>
                      )}
                      <dt>Billed through</dt>
                      <dd>{!isPro ? 'Nothing to pay' : isPlayPlan ? 'Google Play, from the Android app' : 'Razorpay'}</dd>
                    </dl>

                    {isPro && isCancelled && (
                      <p className="dash-callout">The subscription is cancelled. Pro stays on until {renewalDate ?? 'the end of the period you paid for'}.</p>
                    )}
                    {isPro && isPlayPlan && (
                      <p className="dash-sub">
                        It was bought in the ExcelFromPDF Android app, so change or cancel it in the{' '}
                        <a href="https://play.google.com/store/account/subscriptions" target="_blank" rel="noopener noreferrer">Play Store</a>.
                      </p>
                    )}

                    <div className="dash-actions">
                      {!isPro && (
                        <Link to="/pricing" className="btn btn-accent btn-small">
                          Upgrade to Pro <span className="btn-arrow" aria-hidden="true">→</span>
                        </Link>
                      )}
                      {isPro && !isCancelled && planProfile?.subscriptionId && (
                        <button type="button" onClick={() => setShowCancelConfirm(true)} className="dash-action is-danger">
                          Cancel subscription
                        </button>
                      )}
                    </div>
                  </section>

                  <section aria-labelledby="billing-title">
                    <div className="dash-section-head">
                      <h2 id="billing-title" className="dash-h2">Invoices</h2>
                      <p className="dash-sub tabular-nums">
                        {payments.length} {payments.length === 1 ? 'payment' : 'payments'}
                      </p>
                    </div>

                    {loadingPayments ? (
                      <p className="dash-empty dash-muted" aria-busy="true">
                        <Loader2 className="mr-2 inline h-4 w-4 animate-spin align-[-2px]" aria-hidden="true" />
                        Loading invoices
                      </p>
                    ) : payments.length === 0 ? (
                      <div className="dash-empty">
                        <h3>No payments yet</h3>
                        <p>After your first payment, each invoice is listed here to print or save as PDF.</p>
                        {!isPro && <Link to="/pricing" className="dash-textlink">See Pro</Link>}
                      </div>
                    ) : (
                      <div className="dash-table-wrap">
                        <table className="dash-table">
                          <caption className="sr-only">Payments, newest first</caption>
                          <thead>
                            <tr>
                              <th scope="col">Date</th>
                              <th scope="col">Plan</th>
                              <th scope="col" className="is-right">Amount</th>
                              <th scope="col" className="hide-sm">Status</th>
                              <th scope="col">Invoice</th>
                            </tr>
                          </thead>
                          <tbody>
                            {payments.map((p) => (
                              <tr key={p.id}>
                                <td className="num">{formatDate(p.created_at)}</td>
                                <td>
                                  {planLabel(p.plan_id)}
                                  <span className="dash-file-meta">{p.payment_type === 'subscription' ? 'Subscription' : 'One-time'}</span>
                                </td>
                                <td className="num is-right">{formatCurrency(p.display_amount, p.amount, p.currency)}</td>
                                <td className="hide-sm"><span className="dash-status" data-status="completed">Paid</span></td>
                                <td>
                                  <button
                                    type="button"
                                    onClick={() => printInvoice(p, displayName, user?.email ?? '')}
                                    className="dash-action"
                                    aria-label={`Invoice for ${formatDate(p.created_at)}`}
                                  >
                                    <Download className="h-3.5 w-3.5" aria-hidden="true" /> Invoice
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <div className="md:hidden">
                    <button type="button" onClick={handleSignOut} className="dash-action">Sign out</button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {showCancelConfirm && (
        <div className="dash-dialog-backdrop">
          <div className="dash-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cancel-title" aria-describedby="cancel-desc">
            <h2 id="cancel-title">Cancel the subscription?</h2>
            <p id="cancel-desc">
              It stops renewing. You keep Pro until {renewalDate ?? 'the end of the period you paid for'}.
            </p>
            <div className="dash-actions">
              <button type="button" onClick={() => setShowCancelConfirm(false)} className="dash-action" autoFocus>
                Keep Pro
              </button>
              <button type="button" onClick={handleCancelSubscription} disabled={cancelling} className="dash-action is-danger">
                {cancelling ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                {cancelling ? 'Cancelling' : 'Cancel subscription'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  )
}

export default DashboardPage
