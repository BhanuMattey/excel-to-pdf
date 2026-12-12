import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHmac, timingSafeEqual } from 'crypto'
import { eq } from 'drizzle-orm'
import { payments, profiles } from '../db/schema.js'
import { createDb } from './db.js'
import { cancelRazorpaySubscription, rzp, syncRazorpaySubscription } from './billing.js'

// Razorpay webhook for Pro bought on the website. Subscribe it to the
// subscription.* events (activated, charged, pending, halted, cancelled,
// completed, paused, resumed, updated) and payment.refunded. Every subscription
// event is answered by reading the subscription from Razorpay (billing.ts), so
// the payload is only a pointer; the signature still keeps strangers out.

type PaymentEntity = { id: string; order_id?: string | null; invoice_id?: string | null; refund_status?: string | null }
type WebhookBody = {
  event?: string
  payload?: { subscription?: { entity?: { id?: string } }; payment?: { entity?: PaymentEntity } }
}

/** The runtime has already buffered the body and replays it on the request stream. */
function rawBody(req: VercelRequest): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer | string) => chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk))
    req.on('end', () => resolve(Buffer.concat(chunks)))
    req.on('error', reject)
  })
}

function signed(body: Buffer, signature: string | undefined, secret: string) {
  if (!signature) return false
  const expected = Buffer.from(createHmac('sha256', secret).update(body).digest('hex'))
  const received = Buffer.from(signature.trim())
  return expected.length === received.length && timingSafeEqual(expected, received)
}

/** A full refund ends Pro at once and stops any further charge. */
async function handleRefund(payment: PaymentEntity) {
  if (payment.refund_status !== 'full') return 'partial-refund'
  const d = createDb()

  const invoice = payment.invoice_id
    ? await rzp<{ subscription_id?: string | null }>(`/invoices/${encodeURIComponent(payment.invoice_id)}`)
    : null
  const recordId = invoice?.subscription_id || payment.order_id
  if (!recordId) return 'not-ours'

  const [record] = await d.select({ userId: payments.userId, paymentType: payments.paymentType })
    .from(payments).where(eq(payments.id, recordId)).limit(1)
  if (!record?.userId) return 'not-ours'

  // Mark it first, so the subscription.cancelled event that follows cannot hand Pro back.
  const [profile] = await d.select().from(profiles).where(eq(profiles.id, record.userId)).limit(1)
  const onThisPlan = record.paymentType === 'subscription'
    ? profile?.subscriptionId === recordId
    : !!profile?.planId?.startsWith('pro_') && !profile.subscriptionId
  if (onThisPlan) {
    await d.update(profiles).set({ plan: 'free', subscriptionStatus: 'refunded', updatedAt: new Date() })
      .where(eq(profiles.id, record.userId))
  }
  if (record.paymentType === 'one_time') {
    await d.update(payments).set({ status: 'refunded', updatedAt: new Date() }).where(eq(payments.id, recordId))
  } else {
    await cancelRazorpaySubscription(recordId, false)
  }
  return onThisPlan ? 'pro-ended' : 'refund-recorded'
}

export async function handleRazorpayWebhook(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!secret) {
    console.error('[razorpay] RAZORPAY_WEBHOOK_SECRET is not set')
    return res.status(503).json({ error: 'Not configured' })
  }

  const body = await rawBody(req)
  const header = req.headers['x-razorpay-signature']
  if (!signed(body, Array.isArray(header) ? header[0] : header, secret)) {
    return res.status(401).json({ error: 'Invalid signature' })
  }

  let event: WebhookBody
  try {
    event = JSON.parse(body.toString('utf8')) as WebhookBody
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' })
  }

  try {
    let result = 'ignored'
    const subscriptionId = event.payload?.subscription?.entity?.id
    if (event.event?.startsWith('subscription.') && subscriptionId) {
      result = await syncRazorpaySubscription(subscriptionId)
    } else if (event.event === 'payment.refunded' && event.payload?.payment?.entity) {
      result = await handleRefund(event.payload.payment.entity)
    }
    return res.status(200).json({ ok: true, result })
  } catch (error) {
    // A non-2xx makes Razorpay retry.
    console.error('[razorpay]', event.event, error instanceof Error ? error.message : error)
    return res.status(500).json({ error: 'Sync failed' })
  }
}
