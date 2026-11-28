import type { VercelRequest, VercelResponse } from '@vercel/node'
import { sealUserConversions } from '../../src/server/realtime.js'
import { getSessionUser } from '../_auth.js'

// POST /api/conversions/live — returns a short-lived sealed live query for the
// signed-in user's conversion history. The dashboard subscribes to it with
// Neon Realtime and calls this again to renew it before it expires.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const sessionUser = await getSessionUser(req)
  if (!sessionUser) return res.status(401).json({ error: 'Unauthorized' })

  try {
    // A sealed query is a bearer token: never cache it.
    res.setHeader('Cache-Control', 'no-store')
    return res.json(await sealUserConversions(sessionUser.id))
  } catch (err) {
    console.error('[conversions/live]', err)
    return res.status(500).json({ error: 'Failed to create live query' })
  }
}
