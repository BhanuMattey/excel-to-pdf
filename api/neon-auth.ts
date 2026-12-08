import type { VercelRequest, VercelResponse } from '@vercel/node'

// Managed Better Auth URL for the linked Neon branch, written by `neon env pull`.
// Falls back to the endpoint the site used before, until the env var is set.
const NEON_AUTH_BASE = (
  process.env.NEON_AUTH_BASE_URL || 'https://ep-icy-resonance-aqkewacl.neonauth.c-8.us-east-1.aws.neon.tech/neondb/auth'
).replace(/\/$/, '')

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!NEON_AUTH_BASE) {
    console.error('[neon-auth] NEON_AUTH_BASE_URL is not set')
    return res.status(500).json({ error: 'Auth is not configured' })
  }

  // vercel.json rewrites /api/neon-auth/<path> to this function with ?path=<path>
  // (Vercel does not route multi-segment paths to [...path] functions outside Next.js).
  const pathParam = req.query.path
  const pathSegments = Array.isArray(pathParam) ? pathParam : pathParam ? [pathParam] : []
  const pathStr = pathSegments.join('/').replace(/^\/+/, '')

  const reqUrl = new URL(req.url ?? '/', `https://${req.headers.host}`)
  reqUrl.searchParams.delete('path')
  const target = `${NEON_AUTH_BASE}/${pathStr}${reqUrl.search}`

  const forwardHeaders: Record<string, string> = {}
  const skipHeaders = new Set([
    'host', 'connection', 'transfer-encoding', 'te', 'trailer', 'upgrade',
    // Strip these — Neon checks Origin/Referer and rejects cross-origin proxied calls
    'origin', 'referer',
  ])

  for (const [key, val] of Object.entries(req.headers)) {
    const lower = key.toLowerCase()
    if (!val || skipHeaders.has(lower)) continue
    // Vercel adds forwarding headers naming this site's host; Neon Auth rejects
    // them ("Invalid hostname header"), so the call must look like a direct one.
    if (lower === 'forwarded' || lower === 'x-real-ip' || lower.startsWith('x-forwarded-') || lower.startsWith('x-vercel-')) continue
    forwardHeaders[key] = Array.isArray(val) ? val.join(', ') : val
  }

  // Set origin to the Neon auth domain so it looks like a same-origin server call
  forwardHeaders['origin'] = new URL(NEON_AUTH_BASE).origin

  // fetch() rejects Node's Buffer type (Buffer<ArrayBufferLike> is not BodyInit),
  // so re-wrap as a plain Uint8Array.
  let body: Uint8Array<ArrayBuffer> | undefined
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const chunks: Buffer[] = []
    await new Promise<void>((resolve, reject) => {
      req.on('data', (chunk: Buffer) => chunks.push(chunk))
      req.on('end', resolve)
      req.on('error', reject)
    })
    const buf = Buffer.concat(chunks)
    if (buf.length > 0) body = new Uint8Array(buf)
  }

  const upstream = await fetch(target, {
    method: req.method,
    headers: forwardHeaders,
    body,
  })

  res.status(upstream.status)

  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase()
    if (lower === 'transfer-encoding' || lower === 'connection' || lower === 'set-cookie') return
    res.setHeader(key, value)
  })
  // Each cookie separately: setHeader per cookie would keep only the last one,
  // dropping e.g. the session cookie that lets the session (and its token) renew.
  const cookies = upstream.headers.getSetCookie()
  if (cookies.length) res.setHeader('Set-Cookie', cookies)

  const responseBody = await upstream.arrayBuffer()
  res.end(Buffer.from(responseBody))
}
