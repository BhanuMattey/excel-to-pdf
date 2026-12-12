import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHmac, timingSafeEqual } from 'crypto'
import { payments, profiles } from '../../src/db/schema.js'
import { eq } from 'drizzle-orm'
import { createDb } from '../../src/server/db.js'
import { getSessionUser } from '../_auth.js'
import { parsePlanId } from '../../src/lib/pricing.js'
import { billingSource, stopRenewal, syncRazorpaySubscription } from '../../src/server/billing.js'

const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || ''
const PAID_TWICE = 'You already have Pro through Google Play, so this payment will not renew. Contact support and we will refund it.'
const PAID_AGAIN = 'You already have Pro, so this payment will not renew. Contact support and we will refund it.'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  // user_id must come from the verified session, not the request body.
  const sessionUser = await getSessionUser(req)
  if (!sessionUser) return res.status(401).json({ error: 'Unauthorized' })

  const body = req.body as {
    razorpay_order_id?: string
    razorpay_subscription_id?: string
    razorpay_payment_id: string
    razorpay_signature: string
    plan_id?: string
    user_email?: string
  }

  const sigBase = body.razorpay_subscription_id
    ? `${body.razorpay_payment_id}|${body.razorpay_subscription_id}`
    : `${body.razorpay_order_id}|${body.razorpay_payment_id}`

  const expected = createHmac('sha256', RAZORPAY_KEY_SECRET).update(sigBase).digest('hex')
  const received = Buffer.from(String(body.razorpay_signature ?? ''))
  if (received.length !== expected.length || !timingSafeEqual(received, Buffer.from(expected))) {
    return res.status(400).json({ detail: 'Invalid payment signature' })
  }

  const d = createDb()
  try {
    const recordId = body.razorpay_subscription_id || body.razorpay_order_id || ''

    // Ensure the payment record belongs to the session user before updating it.
    const [existingPayment] = await d.select({ userId: payments.userId, planId: payments.planId })
      .from(payments)
      .where(eq(payments.id, recordId))
      .limit(1)

    if (!existingPayment) return res.status(404).json({ detail: 'Payment record not found' })
    if (existingPayment.userId && existingPayment.userId !== sessionUser.id) {
      return res.status(403).json({ detail: 'Forbidden' })
    }

    // The plan is the one the order was created for, never the one the browser names.
    const planId = existingPayment.planId ?? ''
    const parsed = parsePlanId(planId)
    if (!parsed) return res.status(400).json({ detail: `Unknown plan_id: ${planId}` })

    await d.update(payments).set({
      userId: sessionUser.id,
      status: 'paid',
      razorpayPaymentId: body.razorpay_payment_id,
      razorpaySignature: body.razorpay_signature,
      updatedAt: new Date(),
    }).where(eq(payments.id, recordId))

    const basePlan = 'pro'
    const subscriptionId = body.razorpay_subscription_id ?? null

    // A subscription is read back from Razorpay, the same way its webhook does, so the
    // renewal date is Razorpay's and a clash with another live plan is settled once.
    if (subscriptionId) {
      const result = await syncRazorpaySubscription(subscriptionId).catch((err) => {
        console.error('[payment/verify] sync', err instanceof Error ? err.message : err)
        return 'sync-failed'
      })
      if (result === 'play-plan-kept') return res.status(409).json({ detail: PAID_TWICE })
      if (result === 'duplicate') return res.status(409).json({ detail: PAID_AGAIN })
      if (result === 'active' || result === 'pending') {
        const [synced] = await d.select().from(profiles).where(eq(profiles.id, sessionUser.id))
        return res.json({ success: true, plan: basePlan, renewal_date: synced?.renewalDate?.toISOString() ?? null })
      }
      // Not charged yet in Razorpay's eyes (it can lag the checkout by seconds): grant
      // a period now; the webhook corrects the date when the charge lands.
    }

    const isYearly = parsed.cycle === 'yearly'
    const renewalDate = new Date()
    if (isYearly) renewalDate.setFullYear(renewalDate.getFullYear() + 1)
    else renewalDate.setMonth(renewalDate.getMonth() + 1)

    const [existing] = await d.select().from(profiles).where(eq(profiles.id, sessionUser.id))
    if (billingSource(existing) === 'play') {
      if (subscriptionId) await stopRenewal(subscriptionId)
      console.warn(`[payment/verify] ${recordId} paid while Google Play Pro is live; refund it`)
      return res.status(409).json({ detail: PAID_TWICE })
    }
    if (subscriptionId && billingSource(existing) === 'web' && existing?.subscriptionId !== subscriptionId) {
      await stopRenewal(subscriptionId)
      console.warn(`[payment/verify] ${recordId} paid while another web plan is live; refund it`)
      return res.status(409).json({ detail: PAID_AGAIN })
    }
    const update = {
      plan: basePlan,
      planId,
      subscriptionId: body.razorpay_subscription_id ?? null,
      subscriptionStatus: 'active',
      renewalDate,
      updatedAt: new Date(),
    }
    if (existing) {
      await d.update(profiles).set(update).where(eq(profiles.id, sessionUser.id))
    } else {
      await d.insert(profiles).values({ id: sessionUser.id, ...update })
    }

    return res.json({ success: true, plan: basePlan, renewal_date: renewalDate.toISOString() })
  } catch (err) {
    console.error('[payment/verify]', err)
    return res.status(500).json({ detail: 'Payment verification failed' })
  }
}
