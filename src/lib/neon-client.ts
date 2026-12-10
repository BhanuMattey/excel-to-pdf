import { createClient } from '@neondatabase/neon-js'
import { BetterAuthReactAdapter } from '@neondatabase/neon-js/auth/react'
import { authBaseUrl } from './auth-url'

const neonAuthUrl = authBaseUrl()
const neonDataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL

// The prerender step runs this module in Node, where a build without the auth
// env (such as a preview) must still finish: there the client is simply absent.
if (!neonAuthUrl && typeof window !== 'undefined') {
  throw new Error('Missing VITE_NEON_AUTH_URL')
}

const authAdapter = BetterAuthReactAdapter({
  fetchOptions: {
    credentials: 'include',
  },
})

export const neon = neonDataApiUrl && neonAuthUrl
  ? createClient({
    auth: {
      adapter: authAdapter,
      url: neonAuthUrl,
    },
    dataApi: {
      url: neonDataApiUrl,
    },
  })
  : null

export const authClient = neon
  ? neon.auth
  : createClient({
    auth: {
      adapter: authAdapter,
      url: neonAuthUrl,
    },
    dataApi: {
      url: 'https://disabled.invalid/rest/v1',
    },
  }).auth
