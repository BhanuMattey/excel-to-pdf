import { createRealtime, rawSql, type SealedLiveQuery } from '@neon/realtime/server'

/**
 * A row of the live conversion-history query, as the Realtime client decodes
 * it with its default (node-postgres) parsers: timestamps arrive as Date and
 * bigint columns as strings.
 */
export interface LiveConversionRow {
  id: string
  user_id: string | null
  file_name: string
  status: string
  r2_key: string | null
  output_url: string | null
  file_size: string | null
  expires_at: Date | null
  created_at: Date | null
}

let realtime: ReturnType<typeof createRealtime> | null = null

function getRealtime() {
  if (realtime) return realtime
  const secret = process.env.NEON_REALTIME_SECRET
  const databaseUrl = process.env.DATABASE_URL
  if (!secret) throw new Error('NEON_REALTIME_SECRET env var is not set')
  if (!databaseUrl) throw new Error('DATABASE_URL env var is not set')
  // `db` is the database name from the connection string (e.g. "neondb").
  const db = decodeURIComponent(new URL(databaseUrl).pathname.replace(/^\//, ''))
  realtime = createRealtime({ secret, db })
  return realtime
}

// The user id comes from the verified session, never from the request body,
// so the sealed query can only ever return that user's rows.
export function userConversionsQuery(userId: string) {
  return rawSql<LiveConversionRow>(
    `SELECT id, user_id, file_name, status, r2_key, output_url, file_size, expires_at, created_at
     FROM conversions
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT 500`,
    [userId]
  )
}

/** Seals the signed-in user's conversion-history query for the browser. */
export function sealUserConversions(userId: string): Promise<SealedLiveQuery<LiveConversionRow>> {
  return getRealtime().seal({ query: userConversionsQuery(userId) })
}
