import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { authClient } from '../lib/auth-client'
import { conversionService } from '../services/db'
import { getFreeUsage, PlanLimitError, type FreeUsage } from '../services/api'

type UsagePromptType = 'auth' | 'pro'

interface AuthContextValue {
  user: { id: string; email: string; name?: string | null } | null
  loading: boolean
  conversionCount: number
  remainingFreeConversions: number
  hasFreeConversions: boolean
  FREE_CONVERSION_LIMIT: number
  isPro: boolean
  setProStatus: (pro: boolean) => void
  signUp: (email: string, password: string, name: string) => Promise<unknown>
  signIn: (email: string, password: string) => Promise<unknown>
  signOut: () => Promise<void>
  refreshConversionCount: () => Promise<void>
  checkAndIncrementConversions: (count?: number) => boolean
  /**
   * After a conversion fails: give back the free conversions reserved by
   * checkAndIncrementConversions, or, if the server said the free limit is used
   * up, show the visitor as used up and prompt them.
   */
  settleFailedConversion: (count: number, err: unknown) => void
  /** After a download: if a signed-out visitor has used all free conversions, ask them to sign up. */
  promptSignupIfUsedUp: () => void
  showAuthPrompt: boolean
  usagePromptType: UsagePromptType | null
  closeAuthPrompt: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

// Conversion limits:
// - Not logged in: 3 free conversions per 24 hours (per IP), then prompt to sign in.
// - Logged in, 0 anon conversions before sign-up: 5 free conversions.
// - Logged in, did N anon conversions before sign-up: (5 - N) for the account.
//   e.g. did 3 anon → 2 more after sign-up; did 1 anon → 4 more after sign-up.
// The server enforces these (/api/jobs/start) and reports them
// (/api/jobs/usage), counting signed-out visitors by IP so a new incognito
// window or cleared storage doesn't reset them. The counts below are what the
// UI shows; the localStorage ones are only a fallback until the server answers.
const ANON_LIMIT = parseInt(import.meta.env.VITE_FREE_CONVERSION_LIMIT || '3')
const AUTH_LIMIT = parseInt(import.meta.env.VITE_FREE_CONVERSION_LIMIT_AUTH || '5')
const SESSION_TTL_MS = 12 * 60 * 60 * 1000
const ANON_WINDOW_MS = 24 * 60 * 60 * 1000

// anonConversionTimes: when each signed-out conversion started (last 24 hours only)
// anonAtLogin: snapshot of the signed-out count taken at the moment the user logs in/signs up
// ('anonConversions' is the old lifetime counter; cleared along with the rest.)
// PublicNavbar.signOut clears the same keys.
const ANON_STORAGE_KEYS = ['anonConversionTimes', 'anonConversions', 'anonAtLogin'] as const
const getAnonTimes = (): number[] => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem('anonConversionTimes') || '[]')
    const cutoff = Date.now() - ANON_WINDOW_MS
    return Array.isArray(stored) ? stored.filter((t): t is number => typeof t === 'number' && t > cutoff) : []
  } catch {
    return []
  }
}
const setAnonTimes = (times: number[]) => localStorage.setItem('anonConversionTimes', JSON.stringify(times))
const getAnonCount = () => getAnonTimes().length
const getAnonAtLogin = () => parseInt(localStorage.getItem('anonAtLogin') || '0', 10)
const setAnonAtLogin = (n: number) => localStorage.setItem('anonAtLogin', String(n))
const getSessionStartedAt = () => parseInt(localStorage.getItem('authSessionStartedAt') || '0', 10)
const setSessionStartedAt = (n: number) => localStorage.setItem('authSessionStartedAt', String(n))

const normalizeAuthError = (message?: string) => {
  if (!message) return 'Authentication failed. Please try again.'
  if (/404|not found/i.test(message))
    return 'Auth server is not reachable. Make sure the dev server is running.'
  return message
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const { data: session, isPending: loading } = authClient.useSession()
  const user = session?.user ?? null

  const [conversionCount, setConversionCount] = useState(0)
  const [anonymousConversionCount, setAnonymousConversionCount] = useState(() => getAnonCount())
  const [usagePromptType, setUsagePromptType] = useState<UsagePromptType | null>(null)
  // Free usage as the server counts it, for the identity it was fetched for.
  const [serverUsage, setServerUsage] = useState<(FreeUsage & { forUser: string | null }) | null>(null)
  const usageRequest = useRef(0)

  const refreshFreeUsage = useCallback(async () => {
    const request = ++usageRequest.current
    const forUser = user?.id ?? null
    try {
      const usage = await getFreeUsage()
      if (request === usageRequest.current) setServerUsage({ ...usage, forUser })
    } catch {
      /* keep the current numbers on a transient error */
    }
  }, [user?.id])

  useEffect(() => {
    if (!user) {
      setConversionCount(0)
      setAnonymousConversionCount(getAnonCount())
      if (!loading) {
        localStorage.removeItem('session_token')
        refreshFreeUsage()
      }
      return
    }
    setUsagePromptType(null)

    // Refresh the session token from the active session so Bearer auth stays valid after page reload.
    // Free usage is fetched after it, so the server counts this account rather than the IP.
    authClient.getSession().then((res) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const r = res as any
      const token = r?.data?.session?.token ?? r?.data?.token
      if (token) localStorage.setItem('session_token', token)
    }).catch(() => {}).finally(() => refreshFreeUsage())

    conversionService.getConversionCount(user.id)
      .then(setConversionCount)
      .catch(() => {/* keep existing count on transient error */})
  }, [loading, user?.id])

  const signUp = async (email: string, password: string, name: string) => {
    const result = await authClient.signUp.email({ email, password, name })
    if (result.error) throw new Error(normalizeAuthError(result.error.message))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const token = (result.data as any)?.session?.token ?? (result.data as any)?.token
    if (token) localStorage.setItem('session_token', token)
    setAnonAtLogin(getAnonCount())
    setSessionStartedAt(Date.now())
    return result
  }

  const signIn = async (email: string, password: string) => {
    const result = await authClient.signIn.email({ email, password })
    if (result.error) throw new Error(normalizeAuthError(result.error.message))
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const token = (result.data as any)?.session?.token ?? (result.data as any)?.token
    if (token) localStorage.setItem('session_token', token)
    if (result.data?.user) {
      setAnonAtLogin(getAnonCount())
      setSessionStartedAt(Date.now())
      const count = await conversionService.getConversionCount(result.data.user.id).catch(() => 0)
      setConversionCount(count)
    }
    return result
  }

  const signOut = async () => {
    await authClient.signOut()
    localStorage.removeItem('session_token')
    setConversionCount(0)
    ANON_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key))
    localStorage.removeItem('authSessionStartedAt')
    setAnonymousConversionCount(0)
  }

  useEffect(() => {
    if (loading) return
    if (!user) {
      localStorage.removeItem('authSessionStartedAt')
      return
    }

    let startedAt = getSessionStartedAt()
    if (!startedAt) {
      startedAt = Date.now()
      setSessionStartedAt(startedAt)
    }

    const remainingMs = startedAt + SESSION_TTL_MS - Date.now()
    if (remainingMs <= 0) {
      signOut().catch(() => {})
      return
    }

    const timeoutId = window.setTimeout(() => {
      signOut().catch(() => {})
    }, remainingMs)

    return () => window.clearTimeout(timeoutId)
  }, [loading, user?.id])

  const refreshConversionCount = async () => {
    const usage = refreshFreeUsage()
    if (user) {
      const count = await conversionService.getConversionCount(user.id).catch(() => 0)
      setConversionCount(count)
    }
    await usage
  }

  // Fallback until the server answers. Logged-in limit = AUTH_LIMIT (5) minus
  // anon conversions done before login, e.g. did 3 anon → limit is 2 more.
  const getAuthLimit = () => Math.max(0, AUTH_LIMIT - getAnonAtLogin())

  const usage = serverUsage && serverUsage.forUser === (user?.id ?? null) ? serverUsage : null
  const effectiveLimit = usage ? usage.limit : user ? getAuthLimit() : ANON_LIMIT
  const effectiveCount = usage ? usage.used : user ? conversionCount : anonymousConversionCount
  const remainingFreeConversions = Math.max(0, effectiveLimit - effectiveCount)
  const hasFreeConversions = remainingFreeConversions > 0

  // isPro is injected from PlanContext after it loads — start as false until resolved
  const [isPro, setIsPro] = useState(false)

  const checkAndIncrementConversions = (count = 1): boolean => {
    // Pro users have unlimited conversions
    if (isPro) return true
    if (effectiveCount + count > effectiveLimit) {
      setTimeout(() => setUsagePromptType(user ? 'pro' : 'auth'), user ? 300 : 800)
      return false
    }
    // Count it now so the UI updates at once; the server's numbers replace this.
    setServerUsage((u) => (u ? { ...u, used: u.used + count, remaining: Math.max(0, u.remaining - count) } : u))
    if (user) return true
    const next = [...getAnonTimes(), ...Array<number>(count).fill(Date.now())]
    setAnonTimes(next)
    setAnonymousConversionCount(next.length)
    // No prompt here: the conversion is only starting. It comes after the
    // download (promptSignupIfUsedUp) or when a 4th conversion is tried.
    return true
  }

  const promptSignupIfUsedUp = () => {
    if (isPro || user) return
    if (effectiveCount >= effectiveLimit) setTimeout(() => setUsagePromptType('auth'), 1200)
  }

  // Signed-in usage is counted from the database (failed records excluded), so
  // only the anonymous localStorage counter needs to be given back.
  // The server has already refunded what it should (jobs that failed while
  // converting); re-read its count, and undo the local fallback count.
  const refundConversions = (count = 1) => {
    if (isPro) return
    refreshFreeUsage()
    if (user) return
    const times = getAnonTimes()
    const next = times.slice(0, Math.max(0, times.length - count))
    setAnonTimes(next)
    setAnonymousConversionCount(next.length)
  }

  // The server refused because the free limit is used up (e.g. this browser's
  // count was reset by incognito). Show the visitor as used up and prompt.
  const markFreeLimitReached = () => {
    refreshFreeUsage()
    if (user) {
      setTimeout(() => setUsagePromptType('pro'), 300)
      return
    }
    const times = getAnonTimes()
    const next = [...times, ...Array<number>(Math.max(0, ANON_LIMIT - times.length)).fill(Date.now())]
    setAnonTimes(next)
    setAnonymousConversionCount(next.length)
    setTimeout(() => setUsagePromptType('auth'), 800)
  }

  // Called from a conversion's catch block: undo the reservation, unless the
  // server said the free limit is used up.
  const settleFailedConversion = (count: number, err: unknown) => {
    if (err instanceof PlanLimitError && err.code === 'free_limit_reached') markFreeLimitReached()
    else refundConversions(count)
  }

  const setProStatus = (pro: boolean) => setIsPro(pro)

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      // Pro: all conversions on the account; free: those counted towards the free limit.
      conversionCount: isPro ? conversionCount : effectiveCount,
      remainingFreeConversions: isPro ? Infinity : remainingFreeConversions,
      hasFreeConversions: isPro ? true : hasFreeConversions,
      FREE_CONVERSION_LIMIT: isPro ? Infinity : effectiveLimit,
      isPro,
      setProStatus,
      signUp,
      signIn,
      signOut,
      refreshConversionCount,
      checkAndIncrementConversions,
      settleFailedConversion,
      showAuthPrompt: usagePromptType !== null,
      usagePromptType,
      closeAuthPrompt: () => setUsagePromptType(null),
      promptSignupIfUsedUp,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export default AuthContext
