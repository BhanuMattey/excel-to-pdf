import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CircleAlert, Lock, Mail, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import AuthField from './AuthField'
import { useAuth } from '../../context/AuthContext'
import { isValidEmail, validatePassword } from '../../utils/helpers'
import toast from '../../lib/toast'

interface FormErrors {
  fullName?: string
  email?: string
  password?: string
  confirmPassword?: string
  general?: string
}

const SignupForm = () => {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})

  const { signUp } = useAuth()
  const navigate = useNavigate()

  const validate = () => {
    const newErrors: FormErrors = {}
    if (!fullName.trim()) newErrors.fullName = 'Full name is required'
    if (!email) newErrors.email = 'Email is required'
    else if (!isValidEmail(email)) newErrors.email = 'Invalid email format'
    if (!password) {
      newErrors.password = 'Password is required'
    } else {
      const pv = validatePassword(password)
      if (!pv.valid) newErrors.password = pv.message
    }
    if (!confirmPassword) newErrors.confirmPassword = 'Please confirm your password'
    else if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await signUp(email.trim(), password, fullName.trim())
      toast.success('Account created! Sign in to continue.')
      navigate('/login', { replace: true, state: { email } })
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Signup failed. Please try again.'
      toast.error(msg)
      setErrors({ general: msg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full">
      <header className="mb-8">
        <h1 className="t-title mb-2">Create your account</h1>
        <p className="text-base text-gray-500">Free, with 5 conversions to try. No card needed.</p>
      </header>

      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        {errors.general && (
          <Alert variant="destructive">
            <CircleAlert aria-hidden />
            <AlertTitle>The account was not created</AlertTitle>
            <AlertDescription>{errors.general}</AlertDescription>
          </Alert>
        )}

        <AuthField label="Full name" icon={User} value={fullName} onChange={setFullName} error={errors.fullName} placeholder="Your name" autoComplete="name" />
        <AuthField label="Email" type="email" icon={Mail} value={email} onChange={setEmail} error={errors.email} placeholder="you@example.com" autoComplete="email" />
        <AuthField label="Password" type="password" icon={Lock} value={password} onChange={setPassword} error={errors.password} hint="At least 8 characters." placeholder="Create a password" autoComplete="new-password" />
        <AuthField label="Confirm password" type="password" icon={Lock} value={confirmPassword} onChange={setConfirmPassword} error={errors.confirmPassword} placeholder="Type it again" autoComplete="new-password" />

        <Button type="submit" size="lg" disabled={loading} aria-busy={loading} className="mt-1 w-full">
          {loading ? <><Spinner aria-hidden /> Creating account</> : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-base text-gray-500">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  )
}

export default SignupForm
