import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trash2, Loader2, CheckCircle2 } from 'lucide-react'
import { Navbar, Footer } from '../components/layout'
import SEO from '../components/SEO'

const SUPPORT_EMAIL = 'support@excelfrompdf.com'

// Public account-deletion page for ExcelFromPDF and the FlowDocs Android app.
// Google Play requires a web link where users can request deletion without the app.
const DeleteAccountPage = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const ready = name.trim() && email.trim() && confirm.trim() === 'DELETE' && !loading

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready) return
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: 'support',
          message:
            'ACCOUNT AND DATA DELETION REQUEST (web form)\n' +
            'I request deletion of my ExcelFromPDF / FlowDocs account and associated personal data and cloud conversion files.\n' +
            `Account email: ${email.trim()}\n` +
            'Please verify ownership with this email, explain any legally required retention, and confirm when deletion is complete.',
        }),
      })
      const data = await response.json().catch(() => ({} as { error?: string }))
      if (!response.ok) throw new Error(data.error || 'Could not send your request')
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your request')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 outline-none transition focus:border-brand-green-700 focus:ring-2 focus:ring-brand-green-700/10'

  return (
    <div className="min-h-screen flex flex-col">
      <SEO
        title="Delete your account — ExcelFromPDF & FlowDocs"
        description="Request deletion of your ExcelFromPDF / FlowDocs account and the data associated with it."
        canonical="/delete-account"
      />
      <Navbar />

      <main className="flex-grow pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-20">
          <h1 className="t-display mb-6">Delete your account</h1>
          <p className="text-base leading-7 text-gray-600">
            This page is for <strong>ExcelFromPDF</strong> (excelfrompdf.com) and the <strong>FlowDocs</strong> Android app.
            Both use the same account, so a deletion request removes your access on the website and in the app.
          </p>

          <section className="mt-10 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-gray-950 mb-4">How to request deletion</h2>
            <ol className="list-decimal pl-5 space-y-2 text-sm leading-6 text-gray-600">
              <li>In the FlowDocs app: open <em>Account</em> → <em>Request account deletion</em>, type DELETE and submit.</li>
              <li>Or use the form below, or email <a className="text-brand-green-700 underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from your account email.</li>
              <li>We confirm ownership by replying to your account email, then complete the deletion within 30 days and tell you when it is done.</li>
            </ol>
          </section>

          <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-gray-950 mb-4">What is deleted and what is kept</h2>
            <ul className="space-y-2.5 text-sm leading-6 text-gray-600">
              <li><strong>Deleted:</strong> your account (name, email, sign-in details), profile and plan details, conversion history, and any converted files still stored in our cloud.</li>
              <li><strong>Already short-lived:</strong> uploaded and converted files are deleted automatically within 24 hours; hashed IP records for free conversions are deleted after 30 days.</li>
              <li><strong>Kept:</strong> payment and invoice records that tax and accounting law requires us to keep, only for as long as the law requires. These are not used for anything else.</li>
              <li><strong>Subscriptions:</strong> deleting your account does not cancel a Google Play subscription. Cancel it in the Play Store first. Website (Razorpay) plans are cancelled as part of the deletion.</li>
              <li><strong>On your device:</strong> files you saved or shared to your phone or computer stay there; delete them yourself.</li>
            </ul>
          </section>

          <section className="mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-50">
                <Trash2 className="h-4 w-4 text-red-600" />
              </span>
              <h2 className="font-display text-xl font-semibold text-gray-950">Request deletion</h2>
            </div>

            {sent ? (
              <div className="flex items-start gap-3 text-sm leading-6 text-gray-700">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-green-700 mt-0.5" />
                <p>
                  Request received. We will email <strong>{email.trim()}</strong> to confirm it is your account. Your account has
                  not been deleted yet.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="del-name" className="block text-sm font-medium text-gray-700 mb-1.5">Your name</label>
                  <input id="del-name" className={inputClass} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
                </div>
                <div>
                  <label htmlFor="del-email" className="block text-sm font-medium text-gray-700 mb-1.5">Account email</label>
                  <input id="del-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </div>
                <div>
                  <label htmlFor="del-confirm" className="block text-sm font-medium text-gray-700 mb-1.5">Type DELETE to confirm</label>
                  <input id="del-confirm" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoCapitalize="characters" required />
                </div>
                {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
                <button
                  type="submit"
                  disabled={!ready}
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? 'Sending request…' : 'Request account deletion'}
                </button>
              </form>
            )}
          </section>

          <p className="mt-6 text-sm text-gray-500">
            See our <Link className="underline" to="/privacy">Privacy Policy</Link> for how we handle data.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default DeleteAccountPage
