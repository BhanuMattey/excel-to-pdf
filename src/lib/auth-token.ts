import { authClient } from './auth-client'

// The token this site's API routes accept (Authorization: Bearer). Neon Auth
// issues a short-lived JWT; the auth library keeps it in memory and fetches a
// new one when it is about to expire, so ask it each time instead of reusing a
// copy saved at sign-in. localStorage keeps the latest one only as a fallback
// and as the "signed in" marker the API clients check.
const TOKEN_KEY = 'session_token'

function save(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    /* storage blocked: the token is still used for this request */
  }
}

function stored(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

/** A current token for the signed-in user, or null when signed out. */
export async function getAuthToken(): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (await authClient.getSession()) as any
    const token: string | undefined = result?.data?.session?.token
    if (token) {
      save(token)
      return token
    }
    // No session and no error: signed out (or the session ended).
    if (!result?.error) return null
  } catch {
    /* network error: fall back below */
  }
  return stored()
}

/**
 * A new token straight from the auth server, bypassing the library's cache.
 * Used once after a request is refused (401), in case the cached token was
 * rejected before the library thought it had expired (e.g. a wrong clock).
 */
export async function refreshAuthToken(): Promise<string | null> {
  const base = String(import.meta.env.VITE_NEON_AUTH_URL || '').replace(/\/$/, '')
  if (!base) return null
  try {
    const res = await fetch(`${base}/get-session`, { credentials: 'include', cache: 'no-store' })
    const token = res.ok ? res.headers.get('set-auth-jwt') : null
    if (token) {
      save(token)
      return token
    }
  } catch {
    /* fall through */
  }
  return null
}
