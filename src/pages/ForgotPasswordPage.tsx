import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CircleCheck, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import AuthLayout from '../components/auth/AuthLayout'
import SEO from '../components/SEO'
import AuthField from '../components/auth/AuthField'
import { isValidEmail } from '../utils/helpers'
import { authClient } from '../lib/auth-client'
import toast from '../lib/toast'

const APP_URL = window.location.origin

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!email) { setError('Email is required'); return }
    if (!isValidEmail(email)) { setError('Enter a valid email address'); return }

    setLoading(true)
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: `${APP_URL}/reset-password`,
      })
      if (result.error) throw new Error(result.error.message || 'Failed to send reset email. Please try again.')
      setSent(true)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      toast.error(msg)
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <SEO title="Reset your password" description="Get a link to choose a new ExcelFromPDF password." noindex />
    <AuthLayout
      title="Back in, in a minute."
      points={['A reset link arrives by email', 'The link works once and expires soon after', 'Your conversions and plan stay as they were']}
    >
      {sent ? (
        <div>
          <Alert variant="success" className="mb-6">
            <CircleCheck aria-hidden />
            <AlertTitle>Reset link sent</AlertTitle>
            <AlertDescription>It is on its way to <strong className="font-semibold text-foreground">{email}</strong>.</AlertDescription>
          </Alert>
          <h1 className="t-title mb-2">Check your email</h1>
          <p className="text-base text-gray-500">
            Open the email and follow the link to choose a new password. Nothing there after a few minutes?
            Check the spam folder, or{' '}
            <Button variant="link" className="h-auto p-0 text-base" onClick={() => setSent(false)}>send it again</Button>.
          </p>
        </div>
      ) : (
        <div>
          <header className="mb-8">
            <h1 className="t-title mb-2">Forgot your password?</h1>
            <p className="text-base text-gray-500">Enter the email you signed up with and we will send a reset link.</p>
          </header>
          <form onSubmit={handleSubmit} noValidate className="grid gap-5">
            <AuthField
              label="Email"
              type="email"
              icon={Mail}
              value={email}
              onChange={setEmail}
              error={error}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus
            />
            <Button type="submit" size="lg" disabled={loading} aria-busy={loading} className="mt-1 w-full">
              {loading ? <><Spinner aria-hidden /> Sending link</> : 'Send reset link'}
            </Button>
          </form>
        </div>
      )}

      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-base font-medium text-gray-500 hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Back to sign in
      </Link>
    </AuthLayout>
    </>
  )
}

export default ForgotPasswordPage
