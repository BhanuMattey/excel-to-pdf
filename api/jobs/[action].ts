import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getFreeUsage, refundFailedJobs, startJobsWithLimits } from '../../src/server/conversion-limits.js'
import { guestKey } from '../../src/server/client-ip.js'
import { getSessionUser } from '../_auth.js'

// One function for all /api/jobs/* routes (the project is at Vercel's
// function-count limit). Signed-out callers are free users, counted by a
// salted hash of their IP address.
//
// POST /api/jobs/start   { job_ids }  Check page limits, free conversions left
//                                     and the monthly Pro pool; start the jobs.
// GET  /api/jobs/usage                Free conversions used / allowed.
// POST /api/jobs/refund  { job_ids }  Give back free conversions for jobs that
//                                     failed while converting.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const action = String(req.query.action || '')
  const method = action === 'usage' ? 'GET' : 'POST'
  if (!['start', 'usage', 'refund'].includes(action)) return res.status(404).json({ error: 'Not found' })
  if (req.method !== method) return res.status(405).json({ error: 'Method not allowed' })

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body

    if (action === 'refund') {
      const result = await refundFailedJobs(body?.job_ids)
      return result.ok ? res.json({ refunded: result.refunded }) : res.status(400).json({ error: 'Invalid job ids.' })
    }

    const user = await getSessionUser(req)
    const key = guestKey(req)

    if (action === 'usage') {
      res.setHeader('Cache-Control', 'no-store')
      return res.json(await getFreeUsage(user?.id ?? null, key))
    }

    const result = await startJobsWithLimits(body?.job_ids, user?.id ?? null, key)
    if (!result.ok) {
      const { status, ...payload } = result
      return res.status(status).json(payload)
    }
    return res.json(result)
  } catch (err) {
    console.error(`[jobs/${action}]`, err)
    return res.status(500).json({ error: action === 'start' ? 'Could not start conversion.' : 'Request failed.' })
  }
}
