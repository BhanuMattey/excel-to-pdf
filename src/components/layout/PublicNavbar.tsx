import React, { useEffect, useState } from 'react'
import SiteHeader from './SiteHeader'

// Checks for an active session after mount via a dynamic import so the auth
// client stays out of the landing page's critical bundle. Without this the
// navbar always showed Log in / Sign up, making logged-in users think their
// session was lost when they navigated to the PDF-to-Excel tool (path "/").
const useSessionUser = () => {
  const [sessionUser, setSessionUser] = useState<{ id: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    import('../../lib/auth-client')
      .then(({ authClient }) => authClient.getSession())
      .then((res) => {
        if (cancelled) return
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const user = (res as any)?.data?.user ?? null
        setSessionUser(user)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const signOut = async () => {
    const { authClient } = await import('../../lib/auth-client')
    await authClient.signOut()
    // Mirror AuthContext.signOut cleanup so both navbars behave the same.
    localStorage.removeItem('session_token')
    localStorage.removeItem('anonConversionTimes')
    localStorage.removeItem('anonConversions')
    localStorage.removeItem('anonAtLogin')
    localStorage.removeItem('authSessionStartedAt')
    setSessionUser(null)
  }

  return { sessionUser, signOut }
}

const PublicNavbar = ({ sticky = false }: { sticky?: boolean }) => {
  const { sessionUser, signOut } = useSessionUser()
  return <SiteHeader signedIn={!!sessionUser} onSignOut={signOut} sticky={sticky} />
}

export default PublicNavbar
