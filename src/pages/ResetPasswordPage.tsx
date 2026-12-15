import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { CircleAlert, CircleCheck, Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import AuthLayout from '../components/auth/AuthLayout'
import SEO from '../components/SEO'
import AuthField from '../components/auth/AuthField'
import { validatePassword } from '../utils/helpers'
import { authClient } from '../lib/auth-client'
import toast from '../lib/toast'

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = searchParams.get('token') || ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; general?: string }>({})

  useEffect(() => {
    if (!token) {
      setErrors({ general: 'Invalid or missing reset token. Please request a new reset link.' })
    }
  }, [token])

  const validate = () => {
    const e: typeof errors = {}
    if (!password) {
      e.password = 'Password is required'
    } else {
      const pv = validatePassword(password)
      if (!pv.valid) e.password = pv.message
    }
    if (!confirmPassword) e.confirm = 'Please confirm your password'
    else if (password !== confirmPassword) e.confirm = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const result = await authClient.resetPassword({ token, newPassword: password })

      if (result.error) {
        throw new Error(result.error.message || 'Failed to reset password. The link may have expired.')
      }

      setDone(true)
      toast.success('Password reset successfully!')
      setTimeout(() => navigate('/login', { replace: true }), 2500)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong'
      toast.error(msg)
      setErrors({ general: msg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
    <SEO title="Choose a new password" description="Set a new password for your ExcelFromPDF account." noindex />
    <AuthLayout
      title="A new password, then back in."
      points={['Use at least 8 characters', 'The link in your email works once', 'Your conversions and plan stay as they were']}
    >
      {done ? (
        <div>
          <Alert variant="success" className="mb-6">
            <CircleCheck aria-hidden />
            <AlertTitle>Password changed</AlertTitle>
            <AlertDescription>Taking you to sign in.</AlertDescription>
          </Alert>
          <h1 className="t-title mb-2">All set</h1>
          <p className="text-base text-gray-500">
            Sign in with the new password. Not moving on?{' '}
            <Link to="/login" className="font-medium text-primary hover:underline">Go to sign in</Link>.
          </p>
        </div>
      ) : !token ? (
        <div>
          <Alert variant="destructive" className="mb-6">
            <CircleAlert aria-hidden />
            <AlertTitle>This link does not work</AlertTitle>
            <AlertDescription>It is incomplete or has expired. Reset links work once.</AlertDescription>
          </Alert>
          <h1 className="t-title mb-6">Ask for a new link</h1>
          <Button asChild size="lg" className="w-full">
            <Link to="/forgot-password">Send a new reset link</Link>
          </Button>
        </div>
      ) : (
        <div>
          <header className="mb-8">
            <h1 className="t-title mb-2">Choose a new password</h1>
            <p className="text-base text-gray-500">It replaces the old one straight away.</p>
          </header>
          <form onSubmit={handleSubmit} noValidate className="grid gap-5">
            {errors.general && (
              <Alert variant="destructive">
                <CircleAlert aria-hidden />
                <AlertTitle>The password was not changed</AlertTitle>
                <AlertDescription>{errors.general}</AlertDescription>
              </Alert>
            )}
            <AuthField label="New password" type="password" icon={Lock} value={password} onChange={setPassword} error={errors.password} hint="At least 8 characters." placeholder="New password" autoComplete="new-password" autoFocus />
            <AuthField label="Confirm new password" type="password" icon={Lock} value={confirmPassword} onChange={setConfirmPassword} error={errors.confirm} placeholder="Type it again" autoComplete="new-password" />
            <Button type="submit" size="lg" disabled={loading} aria-busy={loading} className="mt-1 w-full">
              {loading ? <><Spinner aria-hidden /> Saving</> : 'Save new password'}
            </Button>
          </form>
        </div>
      )}

      {!done && (
        <p className="mt-6 text-base text-gray-500">
          Remembered it?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
        </p>
      )}
    </AuthLayout>
    </>
  )
}

export default ResetPasswordPage
