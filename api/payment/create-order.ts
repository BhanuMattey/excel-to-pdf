import type { VercelRequest, VercelResponse } from '@vercel/node'
import { randomUUID } from 'crypto'
import { payments } from '../../src/db/schema.js'
import { createDb } from '../../src/server/db.js'
import { getSessionUser } from '../_auth.js'
import { currentProfile, purchaseBlock } from '../../src/server/billing.js'
import { PRICES, minorUnits, parsePlanId, type BillingCycle, type Currency } from '../../src/lib/pricing.js'

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || ''
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || ''

const planName = (cycle: BillingCycle, currency: Currency) =>
  `Professional ${cycle === 'yearly' ? 'Yearly' : 'Monthly'} (${currency})`

const rzpAuth = () => `Basic ${Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64')}`

interface RzpPlan { id: string; period: string; interval: number; item: { amount: number; currency: string; active?: boolean } }

// The Razorpay plan for this price: RAZORPAY_PLAN_ID_<PLAN> if set, else an existing
// plan with the same period, amount and currency, else a new one. Looking first
// stops a fresh plan being made on every checkout.
async function findOrCreatePlan(planId: string, cycle: BillingCycle, currency: Currency, amount: number) {
  const fromEnv = process.env[`RAZORPAY_PLAN_ID_${planId.toUpperCase()}`]
  if (fromEnv) return fromEnv

  for (let skip = 0; skip < 500; skip += 100) {
    const listRes = await fetch(`https://api.razorpay.com/v1/plans?count=100&skip=${skip}`, { headers: { Authorization: rzpAuth() } })
    if (!listRes.ok) break
    const { items = [] } = await listRes.json() as { items?: RzpPlan[] }
    const match = items.find((p) =>
      p.period === cycle && p.interval === 1 && p.item?.amount === amount && p.item?.currency === currency && p.item?.active !== false)
    if (match) return match.id
    if (items.length < 100) break
  }

  const name = planName(cycle, currency)
  const planRes = await fetch('https://api.razorpay.com/v1/plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: rzpAuth() },
    body: JSON.stringify({ period: cycle, interval: 1, item: { name, amount, currency, description: name } }),
  })
  if (!planRes.ok) {
    console.error('[payment/create-order] plan creation failed', planId, await planRes.text())
    return ''
  }
  return (await planRes.json() as { id: string }).id
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  // Require authentication so orders are always tied to a real user.
  const sessionUser = await getSessionUser(req)
  if (!sessionUser) return res.status(401).json({ error: 'Unauthorized' })

  const body = req.body as { plan_id?: string; user_email?: string }
  const planId = body.plan_id ?? ''
  const parsed = parsePlanId(planId)
  if (!parsed) return res.status(400).json({ detail: `Unknown plan_id: ${planId}` })
  const { cycle, currency } = parsed
  const displayAmount = PRICES[currency][cycle]
  const amount = minorUnits(displayAmount)
  const name = planName(cycle, currency)

  // One live Pro plan per account, from one place: no second web plan on top of a
  // live one, and none at all while Pro is billed through Google Play.
  const blocked = purchaseBlock(await currentProfile(sessionUser.id))
  if (blocked) return res.status(409).json({ detail: blocked })

  const d = createDb()

  try {
    // Subscription first; a one-time order only if no plan can be had.
    const rzpPlanId = await findOrCreatePlan(planId, cycle, currency, amount)

    if (rzpPlanId) {
      const subRes = await fetch('https://api.razorpay.com/v1/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: rzpAuth() },
        body: JSON.stringify({
          plan_id: rzpPlanId,
          total_count: 12,
          quantity: 1,
          customer_notify: 1,
          notify_info: { notify_email: body.user_email ?? sessionUser.email },
        }),
      })
      if (!subRes.ok) {
        const err = await subRes.json() as { error?: { description?: string } }
        return res.status(502).json({ detail: err?.error?.description || 'Subscription creation failed' })
      }
      const sub = await subRes.json() as { id: string }
      await d.insert(payments).values({
        id: sub.id,
        userId: sessionUser.id,
        userEmail: body.user_email ?? sessionUser.email,
        planId,
        amount,
        displayAmount,
        currency,
        status: 'created',
        paymentType: 'subscription',
        razorpaySubscriptionId: sub.id,
      })
      return res.json({
        success: true,
        type: 'subscription',
        order: { subscription_id: sub.id, key_id: RAZORPAY_KEY_ID, amount, currency, plan_name: name },
      })
    }

    // Fallback: one-time order
    const orderRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: rzpAuth() },
      body: JSON.stringify({ amount, currency, receipt: randomUUID() }),
    })
    if (!orderRes.ok) {
      const err = await orderRes.json() as { error?: { description?: string } }
      return res.status(502).json({ detail: err?.error?.description || 'Order creation failed' })
    }
    const order = await orderRes.json() as { id: string; amount: number; currency: string }
    await d.insert(payments).values({
      id: order.id,
      userId: sessionUser.id,
      userEmail: body.user_email ?? sessionUser.email,
      planId,
      amount: order.amount,
      displayAmount,
      currency: order.currency,
      status: 'created',
      paymentType: 'one_time',
    })
    return res.json({
      success: true,
      type: 'order',
      order: { order_id: order.id, key_id: RAZORPAY_KEY_ID, amount: order.amount, currency: order.currency, plan_name: name },
    })
  } catch (err) {
    console.error('[payment/create-order]', err)
    return res.status(500).json({ detail: 'Order creation failed' })
  }
}
