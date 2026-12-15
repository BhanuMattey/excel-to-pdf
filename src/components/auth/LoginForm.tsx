import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CircleAlert, Lock, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import AuthField from './AuthField'
import { useAuth } from '../../context/AuthContext'
import { isValidEmail } from '../../utils/helpers'
import toast from '../../lib/toast'

interface LoginErrors {
  email?: string
  password?: string
  general?: string
}

interface LocationState {
  from?: {
    pathname?: string
  }
}

const LoginForm = () => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<LoginErrors>({})

  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const locationState = location.state as LocationState | null
  const redirectTo = locationState?.from?.pathname || '/dashboard'

  const validate = () => {
    const newErrors: LoginErrors = {}
    if (!email) newErrors.email = 'Email is required'
    else if (!isValidEmail(email)) newErrors.email = 'Invalid email format'
    if (!password) newErrors.password = 'Password is required'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await signIn(email.trim(), password)
      toast.success('Welcome back!')
      navigate(redirectTo, { replace: true })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Login failed. Please check your credentials.'
      toast.error(msg)
      setErrors({ general: msg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full">
      <header className="mb-8">
        <h1 className="t-title mb-2">Welcome back</h1>
        <p className="text-base text-gray-500">Sign in to see your conversions and your plan.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        {errors.general && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertTitle>Sign-in failed</AlertTitle>
            <AlertDescription>{errors.general}</AlertDescription>
          </Alert>
        )}

        <AuthField
          label="Email"
          type="email"
          icon={Mail}
          value={email}
          onChange={setEmail}
          error={errors.email}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <AuthField
          label="Password"
          type="password"
          icon={Lock}
          value={password}
          onChange={setPassword}
          error={errors.password}
          placeholder="Your password"
          autoComplete="current-password"
          labelAside={<Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">Forgot password?</Link>}
        />

        <Button type="submit" size="lg" disabled={loading} aria-busy={loading} className="mt-1 w-full">
          {loading ? <><Spinner aria-hidden /> Signing in</> : 'Sign in'}
        </Button>
      </form>

      <p className="mt-6 text-base text-gray-500">
        No account yet?{' '}
        <Link to="/signup" className="font-medium text-primary hover:underline">Sign up free</Link>
      </p>
    </div>
  )
}

export default LoginForm
