import type { VercelRequest, VercelResponse } from '@vercel/node'
import { startJobsWithLimits } from '../../src/server/conversion-limits.js'
import { getSessionUser } from '../_auth.js'

// POST /api/jobs/start  { job_ids: string[] }
// Starts uploaded conversion jobs after checking page limits and the monthly
// Pro page pool. Signed-out callers are treated as free users.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const user = await getSessionUser(req)
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body
    const result = await startJobsWithLimits(body?.job_ids, user?.id ?? null)
    if (!result.ok) {
      const { status, ...payload } = result
      return res.status(status).json(payload)
    }
    return res.json(result)
  } catch (err) {
    console.error('[jobs/start]', err)
    return res.status(500).json({ error: 'Could not start conversion.' })
  }
}
