// VITE_NEON_AUTH_URL normally points at our own proxy (/api/neon-auth). Call
// that proxy on the domain the page is served from, so the site works on
// excelfrompdf.com and www.excelfrompdf.com alike (a different host would be
// cross-origin and blocked by the Content-Security-Policy). Any other URL,
// such as Neon's own auth endpoint, is used as given.
export function authBaseUrl(): string {
  const raw = String(import.meta.env.VITE_NEON_AUTH_URL || '').replace(/\/$/, '')
  if (!raw || typeof window === 'undefined') return raw
  try {
    const url = new URL(raw, window.location.origin)
    if (url.pathname.startsWith('/api/neon-auth')) return `${window.location.origin}${url.pathname}`
  } catch {
    /* not a URL: use it unchanged */
  }
  return raw
}
