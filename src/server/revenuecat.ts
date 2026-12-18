import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHash, timingSafeEqual } from 'crypto'
import { eq } from 'drizzle-orm'
import { neon } from '@neondatabase/serverless'
import { profiles } from '../db/schema.js'
import { createDb } from './db.js'
import { billingSource } from './billing.js'

// Google Play subscriptions bought in the ExcelFromPDF Android app, through RevenueCat.
// The app identifies RevenueCat customers by the Neon Auth user id, so a webhook
// event names the account whose profile to update. Every event is answered by
// re-reading the customer from RevenueCat's REST API (v2), which RevenueCat recommends:
// retries, out-of-order delivery and transfers then all converge on the truth.
//
// Plans written here use plan_id 'play_pro_<cycle>' and never touch `payments`.
// A Play plan is changed and cancelled only in the Play Store; while a website
// (Razorpay) plan is live it is never replaced (see billing.ts).

const ENTITLEMENT = 'pro' // the entitlement's lookup_key in RevenueCat
const ANONYMOUS = '$RCAnonymousID:'
const API = 'https://api.revenuecat.com/v2'

type List<T> = { items: T[]; next_page?: string | null }
type Product = { id: string; store_identifier: string }
type Entitlement = { lookup_key: string; products?: List<Product> }
type Subscription = {
  product_id: string | null
  gives_access: boolean
  auto_renewal_status: string
  current_period_ends_at: number | null // ms since epoch; null when paused indefinitely
  entitlements?: List<Entitlement>
}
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

/** GET a v2 path (or a next_page URL); null on 404, which v2 returns for a customer RevenueCat has never seen. */
async function rcGet<T>(pathOrUrl: string): Promise<T | null> {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${API}${pathOrUrl.startsWith('/v2/') ? pathOrUrl.slice(3) : pathOrUrl}`
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.REVENUECAT_SECRET_KEY}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`RevenueCat ${new URL(url).pathname} failed (${response.status})`)
  return await response.json() as T
}

let projectId: string | undefined = process.env.REVENUECAT_PROJECT_ID?.trim() || undefined

/** A secret key belongs to one project; REVENUECAT_PROJECT_ID is optional and saves this lookup. */
async function project() {
  if (projectId) return projectId
  const list = await rcGet<List<{ id: string }>>('/projects')
  if (list?.items.length !== 1) throw new Error(`Expected one RevenueCat project, found ${list?.items.length ?? 0}; set REVENUECAT_PROJECT_ID`)
  return (projectId = list.items[0].id)
}

async function fetchSubscriptions(userId: string) {
  const all: Subscription[] = []
  let page: string | null | undefined = `/projects/${await project()}/customers/${encodeURIComponent(userId)}/subscriptions?limit=100`
  while (page) {
    const list: List<Subscription> | null = await rcGet<List<Subscription>>(page)
    if (!list) break
    all.push(...list.items)
    page = list.next_page
  }
  return all
}

async function syncProfile(userId: string) {
  // gives_access is RevenueCat's own access decision, so it covers trials and grace periods.
  const subscriptions = (await fetchSubscriptions(userId))
    .filter(sub => sub.gives_access && sub.entitlements?.items.some(e => e.lookup_key === ENTITLEMENT))
    // The one that runs longest; null (paused indefinitely) sorts first.
    .sort((a, b) => (b.current_period_ends_at ?? Infinity) - (a.current_period_ends_at ?? Infinity))
  const subscription = subscriptions[0]
  const active = !!subscription

  const d = createDb()
  const [existing] = await d.select().from(profiles).where(eq(profiles.id, userId)).limit(1)
  const playManaged = !!existing?.planId?.startsWith('play_')

  if (!active) {
    if (existing && playManaged && existing.plan === 'pro') {
      await d.update(profiles).set({ plan: 'free', subscriptionStatus: 'expired', updatedAt: new Date() }).where(eq(profiles.id, userId))
    }
    return 'inactive'
  }

  // Never overwrite a live plan bought on the website. The app should not have sold
  // this (the profile API reports billingSource 'web'); it has to be refunded in Play.
  if (billingSource(existing) === 'web') {
    console.warn(`[revenuecat] ${userId} bought Pro in Google Play while a website plan is live; refund it in Play Console`)
    return 'website-plan-kept'
  }

  // product_id is RevenueCat's id; the store identifier (e.g. flowdocs_pro:yearly) names the cycle.
  const product = subscription.entitlements?.items
    .flatMap(e => e.products?.items ?? [])
    .find(p => p.id === subscription.product_id)?.store_identifier ?? subscription.product_id ?? ''
  const cancelled = subscription.auto_renewal_status === 'will_not_renew'
  const update = {
    plan: 'pro',
    planId: `play_pro_${/year|annual/i.test(product) ? 'yearly' : 'monthly'}`,
    subscriptionId: null, // The website's cancel button is Razorpay-only; Play subscriptions are managed in Play.
    subscriptionStatus: cancelled ? 'cancelled' : 'active',
    renewalDate: subscription.current_period_ends_at ? new Date(subscription.current_period_ends_at) : null,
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
