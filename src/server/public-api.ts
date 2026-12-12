import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleBlogRequest } from './blog.js'
import { sendContactEmails } from './contact-email.js'
import { handleRazorpayWebhook } from './razorpay.js'
import { handleRevenueCatWebhook } from './revenuecat.js'

// Public read/write endpoints share one function to fit the existing Hobby plan.
// Vercel rewrites /api/blog, /api/contact, /api/razorpay and /api/revenuecat here with a fixed resource selector.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.query.resource === 'blog') {
    const result = await handleBlogRequest(req.method, req.url || '/api/blog')
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value)
    return res.status(result.status).json(result.body)
  }
  if (req.query.resource === 'revenuecat') return handleRevenueCatWebhook(req, res)
  if (req.query.resource === 'razorpay') return handleRazorpayWebhook(req, res)
  if (req.query.resource !== 'contact') return res.status(404).json({ error: 'Not found' })
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const result = await sendContactEmails(req.body)
    if (!result.ok) return res.status(result.status).json({ error: result.error })
    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('[contact]', error)
    return res.status(500).json({ error: 'Failed to send message' })
  }
}
