import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'

type RetriableConfig = InternalAxiosRequestConfig & { _authRetried?: boolean }

// Signed out: no token saved, and the auth library is never loaded (it stays
// out of the landing page's bundle).
function signedIn(): boolean {
  try {
    return Boolean(localStorage.getItem('session_token'))
  } catch {
    return false
  }
}

/**
 * Makes an axios client send a current login token with every request to this
 * site's API, and retry once with a new token if a request is refused (401).
 */
export function withAuth(client: AxiosInstance): AxiosInstance {
  client.interceptors.request.use(async (config: RetriableConfig) => {
    // A retry already carries the token it was refreshed with.
    if (config._authRetried || !signedIn()) return config
    const { getAuthToken } = await import('./auth-token')
    const token = await getAuthToken()
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
    return config
  })

  client.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    if (error.response?.status !== 401 || !config || config._authRetried || !signedIn()) throw error
    const { refreshAuthToken } = await import('./auth-token')
    const token = await refreshAuthToken()
    if (!token) throw error
    config._authRetried = true
    config.headers.set('Authorization', `Bearer ${token}`)
    return client.request(config)
  })

  return client
}
