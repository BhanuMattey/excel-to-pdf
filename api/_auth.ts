import type { IncomingMessage } from 'http'
import type { VercelRequest } from '@vercel/node'
import { neon } from '@neondatabase/serverless'
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose'

export interface SessionUser {
  id: string
  email: string
}

function extractToken(req: IncomingMessage | VercelRequest): string | null {
  const auth = (req.headers as Record<string, string | string[] | undefined>).authorization
  if (auth) {
    const val = Array.isArray(auth) ? auth[0] : auth
    if (val?.toLowerCase().startsWith('bearer ')) return val.slice(7).trim()
  }
  return null
}

function databaseSql() {
  const raw = process.env.DATABASE_URL
  if (!raw) throw new Error('DATABASE_URL env var is not set')
  const url = new URL(raw)
  url.searchParams.delete('channel_binding')
  return neon(url.toString())
}

// ── JWT (Neon Auth / Managed Better Auth) ───────────────────────────────────
// Tokens are verified against the Neon Auth JWKS: signature, expiry, issuer
// and audience. NEON_AUTH_BASE_URL is written by `neon env pull`; until it is
// set in a deployment, the auth endpoint the site used before stays in effect.
const DEFAULT_NEON_AUTH_BASE_URL = 'https://ep-icy-resonance-aqkewacl.neonauth.c-8.us-east-1.aws.neon.tech/neondb/auth'

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null
let jwksFor = ''

function getJwks(authBaseUrl: string) {
  const jwksUrl = process.env.NEON_AUTH_JWKS_URL || `${authBaseUrl.replace(/\/$/, '')}/.well-known/jwks.json`
  if (!jwks || jwksFor !== jwksUrl) {
    jwks = createRemoteJWKSet(new URL(jwksUrl))
    jwksFor = jwksUrl
  }
  return jwks
}

async function verifyJwt(token: string): Promise<SessionUser | null> {
  const authBaseUrl = process.env.NEON_AUTH_BASE_URL || DEFAULT_NEON_AUTH_BASE_URL
  const origin = new URL(authBaseUrl).origin

  let payload: JWTPayload
  try {
    ;({ payload } = await jwtVerify(token, getJwks(authBaseUrl), { issuer: origin, audience: origin }))
  } catch (err) {
    // Why the token was refused (e.g. ERR_JWT_EXPIRED, ERR_JWT_CLAIM_VALIDATION_FAILED
    // for a wrong issuer/audience), never the token itself.
    const code = (err as { code?: string }).code ?? 'unknown'
    const claim = (err as { claim?: string }).claim
    console.warn(`[_auth] JWT rejected: ${code}${claim ? ` (claim: ${claim})` : ''}`)
    return null
  }

  const id = payload.sub
  if (!id) return null
  const email = typeof payload.email === 'string' ? payload.email : await lookupEmail(id)
  return email ? { id, email } : null
}

async function lookupEmail(userId: string): Promise<string | null> {
  try {
    const rows = await databaseSql()`SELECT email FROM neon_auth."user" WHERE id = ${userId} LIMIT 1`
    return (rows[0]?.email as string | undefined) ?? null
  } catch (err) {
    console.error('[_auth] DB error:', err)
    return null
  }
}

// ── Opaque session tokens ───────────────────────────────────────────────────

async function lookupSessionToken(token: string): Promise<SessionUser | null> {
  try {
    const rows = await databaseSql()`
      SELECT s."userId" AS user_id, s."expiresAt" AS expires_at, u.email
      FROM neon_auth.session s
      JOIN neon_auth."user" u ON u.id = s."userId"
      WHERE s.token = ${token}
      LIMIT 1`
    const row = rows[0]
    if (!row) return null
    if (new Date(row.expires_at as string) < new Date()) return null
    return { id: row.user_id as string, email: row.email as string }
  } catch (err) {
    console.error('[_auth] DB error:', err)
    return null
  }
}

/**
 * Resolves the signed-in user from the request's Bearer token: a Neon Auth
 * JWT (verified against the JWKS) or an opaque session token (looked up in
 * neon_auth.session). Returns null when the token is missing or invalid.
 */
export async function getSessionUser(
  req: IncomingMessage | VercelRequest
): Promise<SessionUser | null> {
  const token = extractToken(req)
  if (!token) return null
  return token.split('.').length === 3 ? verifyJwt(token) : lookupSessionToken(token)
}
