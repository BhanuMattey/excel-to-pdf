import React, { lazy, Suspense, useEffect } from 'react'
import { GooeyToaster } from 'goey-toast'
import 'goey-toast/styles.css'
import { AuthProvider, useAuth } from './context/AuthContext'
import { PlanProvider, usePlan } from './context/PlanContext'

const AuthPromptModal = lazy(() => import('./components/auth/AuthPromptModal'))

function PlanSyncBridge() {
  const { isPro } = usePlan()
  const { setProStatus } = useAuth()
  useEffect(() => { setProStatus(isPro) }, [isPro, setProStatus])
  return null
}

function AuthPromptBridge() {
  const { showAuthPrompt, usagePromptType, closeAuthPrompt } = useAuth()
  // Load the modal only once it is needed, and never let it hold up the page.
  if (!showAuthPrompt) return null
  return (
    <Suspense fallback={null}>
      <AuthPromptModal isOpen={showAuthPrompt} onClose={closeAuthPrompt} type={usagePromptType ?? 'auth'} />
    </Suspense>
  )
}

const AppProviders = ({ children }: { children: React.ReactNode }) => (
  <AuthProvider>
    <PlanProvider>
        <PlanSyncBridge />
        {children}
        <AuthPromptBridge />
        {/* Quiet by default: no sound, no timestamp. Calls go through src/lib/toast.ts. */}
        <GooeyToaster position="top-right" duration={4000} preset="smooth" sound={false} showTimestamp={false} closeOnEscape />
    </PlanProvider>
  </AuthProvider>
)

export default AppProviders
