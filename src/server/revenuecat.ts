import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHash, timingSafeEqual } from 'crypto'
import { eq } from 'drizzle-orm'
import { neon } from '@neondatabase/serverless'
import { profiles } from '../db/schema.js'
import { createDb } from './db.js'

// Google Play subscriptions bought in the FlowDocs Android app, through RevenueCat.
// The app identifies RevenueCat customers by the Neon Auth user id, so a webhook
// event names the account whose profile to update. Every event is answered by
// re-reading the customer from RevenueCat's REST API, which RevenueCat recommends:
// retries, out-of-order delivery and transfers then all converge on the truth.
//
// Plans written here use plan_id 'play_pro_<cycle>' and never touch `payments`,
// so expiry can return the profile to 'free' (isProUser also honours any paid
// Razorpay payment, which would otherwise keep a lapsed subscriber Pro forever).

const ENTITLEMENT = 'pro'
const ANONYMOUS = '$RCAnonymousID:'

type Entitlement = { expires_date: string | null; grace_period_expires_date?: string | null; product_identifier: string }
type Subscription = { unsubscribe_detected_at?: string | null; expires_date?: string | null }
type Subscriber = { entitlements?: Record<string, Entitlement>; subscriptions?: Record<string, Subscription> }
type WebhookEvent = {
  type?: string
  app_user_id?: string
  original_app_user_id?: string
  aliases?: string[]
  transferred_from?: string[]
  transferred_to?: string[]
}

function digest(value: string) {
  return createHash('sha256').update(value).digest()
}

/** RevenueCat sends the Authorization value configured on the webhook, verbatim. */
function authorized(req: VercelRequest) {
  const expected = process.env.REVENUECAT_WEBHOOK_AUTH?.trim()
  const header = req.headers.authorization
  const received = Array.isArray(header) ? header[0] : header
  if (!expected || !received) return false
  return timingSafeEqual(digest(received.trim()), digest(expected))
}

function accountIds(event: WebhookEvent) {
  const ids = [
    event.app_user_id, event.original_app_user_id,
    ...(event.aliases ?? []), ...(event.transferred_from ?? []), ...(event.transferred_to ?? []),
  ]
  return [...new Set(ids.filter((id): id is string =>
    typeof id === 'string' && id.length > 0 && id.length <= 128 && !id.startsWith(ANONYMOUS)))]
}

async function existingAccounts(ids: string[]) {
  if (!ids.length) return []
  const url = new URL(process.env.DATABASE_URL || '')
  url.searchParams.delete('channel_binding')
  const rows = await neon(url.toString())`SELECT id FROM neon_auth."user" WHERE id = ANY(${ids})`
  return rows.map(row => row.id as string)
}

async function fetchSubscriber(userId: string): Promise<Subscriber> {
  const response = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
    headers: { Authorization: `Bearer ${process.env.REVENUECAT_SECRET_KEY}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`RevenueCat subscriber lookup failed (${response.status})`)
  const body = await response.json() as { subscriber?: Subscriber }
  return body.subscriber ?? {}
}

const future = (value?: string | null) => !!value && Date.parse(value) > Date.now()

async function syncProfile(userId: string) {
  const subscriber = await fetchSubscriber(userId)
  const entitlement = subscriber.entitlements?.[ENTITLEMENT]
  // A null expires_date is a lifetime (non-expiring) grant.
  const active = !!entitlement && (entitlement.expires_date === null || future(entitlement.expires_date) || future(entitlement.grace_period_expires_date))

  const d = createDb()
  const [existing] = await d.select().from(profiles).where(eq(profiles.id, userId)).limit(1)
  const playManaged = !!existing?.planId?.startsWith('play_')

  if (!active) {
    if (existing && playManaged && existing.plan === 'pro') {
      await d.update(profiles).set({ plan: 'free', subscriptionStatus: 'expired', updatedAt: new Date() }).where(eq(profiles.id, userId))
    }
    return 'inactive'
  }

  // Never overwrite a live Razorpay subscription bought on the website.
  const razorpayActive = !!existing && !playManaged && existing.plan === 'pro' && !!existing.planId?.startsWith('pro_') && future(existing.renewalDate?.toISOString())
  if (razorpayActive) return 'website-plan-kept'

  const product = entitlement!.product_identifier
  const cancelled = !!subscriber.subscriptions?.[product.split(':')[0]]?.unsubscribe_detected_at
  const update = {
    plan: 'pro',
    planId: `play_pro_${/year|annual/i.test(product) ? 'yearly' : 'monthly'}`,
    subscriptionId: null, // The website's cancel button is Razorpay-only; Play subscriptions are managed in Play.
    subscriptionStatus: cancelled ? 'cancelled' : 'active',
    renewalDate: entitlement!.expires_date ? new Date(entitlement!.expires_date) : null,
    updatedAt: new Date(),
  }
  if (existing) await d.update(profiles).set(update).where(eq(profiles.id, userId))
  else await d.insert(profiles).values({ id: userId, ...update })
  return 'active'
}

export async function handleRevenueCatWebhook(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  if (!process.env.REVENUECAT_WEBHOOK_AUTH || !process.env.REVENUECAT_SECRET_KEY) {
    console.error('[revenuecat] REVENUECAT_WEBHOOK_AUTH or REVENUECAT_SECRET_KEY is not set')
    return res.status(503).json({ error: 'Not configured' })
  }
  if (!authorized(req)) return res.status(401).json({ error: 'Unauthorized' })

  const event = (req.body as { event?: WebhookEvent } | undefined)?.event
  if (!event?.type) return res.status(400).json({ error: 'Missing event' })
  if (event.type === 'TEST') return res.status(200).json({ ok: true })

  try {
    const ids = await existingAccounts(accountIds(event))
    const results: Record<string, string> = {}
    for (const id of ids) results[id] = await syncProfile(id)
    return res.status(200).json({ ok: true, synced: Object.keys(results).length })
  } catch (error) {
    // A non-200 makes RevenueCat retry with backoff.
    console.error('[revenuecat]', error instanceof Error ? error.message : error)
    return res.status(500).json({ error: 'Sync failed' })
  }
}
