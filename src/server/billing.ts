import { eq } from 'drizzle-orm'
import { payments, profiles } from '../db/schema.js'
import { createDb } from './db.js'

// One place for who has Pro and who bills it.
//
// Pro is billed either on the website (Razorpay, plan_id 'pro_<cycle>_<currency>')
// or in the ExcelFromPDF Android app (Google Play through RevenueCat, plan_id 'play_pro_<cycle>').
// Each is changed and cancelled only where it was bought, and while one is live
// the other cannot be bought, so nobody pays twice.
//
// A web plan lasts until its renewal_date, which the Razorpay webhook moves on at
// every charge (plus a few days' grace for a late webhook or a retried charge).
// A Play plan lasts while RevenueCat says it gives access; its webhook sets plan.

export type Profile = typeof profiles.$inferSelect
export type BillingSource = 'web' | 'play' | null

const DAY = 24 * 60 * 60 * 1000
const GRACE_DAYS = 3
export const PLAY_MANAGE_URL = 'https://play.google.com/store/account/subscriptions'

export const isWebPlan = (planId?: string | null) => !!planId?.startsWith('pro_')
export const isPlayPlan = (planId?: string | null) => !!planId?.startsWith('play_')

/** Whether this profile has Pro right now. */
export function hasPro(profile: Pick<Profile, 'plan' | 'planId' | 'renewalDate'> | null | undefined, now = Date.now()) {
  if (profile?.plan !== 'pro') return false
  if (!isWebPlan(profile.planId) || !profile.renewalDate) return true
  return profile.renewalDate.getTime() + GRACE_DAYS * DAY > now
}

export function billingSource(profile: Profile | null | undefined): BillingSource {
  if (!hasPro(profile)) return null
  return isPlayPlan(profile!.planId) ? 'play' : isWebPlan(profile!.planId) ? 'web' : null
}

/** Why this user may not start a new purchase, or null if they may. */
export function purchaseBlock(profile: Profile | null | undefined) {
  const source = billingSource(profile)
  if (source === 'play') {
    return 'Your Pro plan is billed through Google Play from the ExcelFromPDF Android app. Change or cancel it in the Play Store.'
  }
  if (source === 'web') {
    const until = profile!.renewalDate ? ` until ${profile!.renewalDate.toISOString().slice(0, 10)}` : ''
    return profile!.subscriptionStatus === 'cancelled'
      ? `You already have Pro${until}. You can buy it again after that date.`
      : `You already have Pro${until}. Manage it from your dashboard.`
  }
  return null
}

// ── Razorpay ────────────────────────────────────────────────────────────────

const RZP = 'https://api.razorpay.com/v1'
const rzpAuth = () =>
  `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID || ''}:${process.env.RAZORPAY_KEY_SECRET || ''}`).toString('base64')}`

export type RzpSubscription = { id: string; status: string; current_end: number | null }

export async function rzp<T>(path: string, init?: RequestInit): Promise<T | null> {
  const response = await fetch(`${RZP}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: rzpAuth(), ...init?.headers },
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Razorpay ${init?.method ?? 'GET'} ${path.split('?')[0]} failed (${response.status}): ${await response.text()}`)
  return await response.json() as T
}

export const fetchRazorpaySubscription = (id: string) => rzp<RzpSubscription>(`/subscriptions/${encodeURIComponent(id)}`)

/** Stops a subscription renewing (atCycleEnd) or ends it now. A subscription already over is left alone. */
export async function cancelRazorpaySubscription(id: string, atCycleEnd: boolean) {
  const sub = await fetchRazorpaySubscription(id)
  if (!sub || ['cancelled', 'completed', 'expired', 'halted'].includes(sub.status)) return sub
  return rzp<RzpSubscription>(`/subscriptions/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ cancel_at_cycle_end: atCycleEnd ? 1 : 0 }),
  })
}

/** Best effort: a subscription already set to stop at its cycle end makes Razorpay refuse a second cancel. */
export async function stopRenewal(id: string) {
  try {
    await cancelRazorpaySubscription(id, true)
  } catch (error) {
    console.warn('[billing] could not stop renewal of', id, error instanceof Error ? error.message : error)
  }
}

const LIVE = new Set(['active', 'pending']) // pending: a renewal charge failed and Razorpay is retrying
const OVER = new Set(['cancelled', 'completed', 'expired'])

/**
 * Brings the owner's profile in line with a Razorpay subscription, read fresh from
 * Razorpay so retried, late or out-of-order webhooks all land on the same state.
 */
export async function syncRazorpaySubscription(subscriptionId: string): Promise<string> {
  const d = createDb()
  const [record] = await d.select({ userId: payments.userId, planId: payments.planId })
    .from(payments).where(eq(payments.id, subscriptionId)).limit(1)
  if (!record?.userId || !isWebPlan(record.planId)) return 'not-ours'

  const sub = await fetchRazorpaySubscription(subscriptionId)
  if (!sub) return 'missing'
  if (sub.status === 'created' || sub.status === 'authenticated') return 'not-charged-yet'

  const userId = record.userId
  const [profile] = await d.select().from(profiles).where(eq(profiles.id, userId)).limit(1)
  const isCurrent = profile?.subscriptionId === subscriptionId
  const periodEnd = sub.current_end ? new Date(sub.current_end * 1000) : null

  // A refunded subscription ends at once, whatever period it had left.
  if (isCurrent && profile?.subscriptionStatus === 'refunded') return 'refunded'

  if (LIVE.has(sub.status)) {
    if (sub.status === 'active') {
      await d.update(payments).set({ status: 'paid', updatedAt: new Date() })
        .where(eq(payments.id, subscriptionId))
    }
    if (!isCurrent) {
      if (sub.status === 'pending') return 'not-current'
      // A Play plan that is still live keeps the account: this web subscription must not renew.
      if (billingSource(profile) === 'play') {
        await stopRenewal(subscriptionId)
        console.warn(`[billing] ${subscriptionId} paid while Google Play Pro is live; renewal stopped, refund the first charge`)
        return 'play-plan-kept'
      }
      // A second web subscription (two checkout tabs at once): the plan already on the
      // account stays, and this one stops renewing.
      if (billingSource(profile) === 'web') {
        await stopRenewal(subscriptionId)
        console.warn(`[billing] ${subscriptionId} paid while ${profile?.subscriptionId ?? 'a web plan'} is live; renewal stopped, refund the first charge`)
        return 'duplicate'
      }
    }
    const update = {
      plan: 'pro',
      planId: record.planId,
      subscriptionId,
      // A cancellation made on the dashboard stops renewal but Razorpay keeps the
      // subscription active until the period ends, so keep showing 'cancelled'.
      subscriptionStatus: isCurrent && profile?.subscriptionStatus === 'cancelled' ? 'cancelled'
        : sub.status === 'pending' ? 'payment_pending' : 'active',
      renewalDate: periodEnd ?? profile?.renewalDate ?? null,
      updatedAt: new Date(),
    }
    if (profile) await d.update(profiles).set(update).where(eq(profiles.id, userId))
    else await d.insert(profiles).values({ id: userId, ...update })
    return sub.status
  }

  // Ended, halted or paused: only the subscription the profile is on can change it.
  if (!isCurrent) return 'not-current'
  const paidUntilLater = OVER.has(sub.status) && !!periodEnd && periodEnd.getTime() > Date.now()
  await d.update(profiles).set({
    plan: paidUntilLater ? 'pro' : 'free',
    subscriptionStatus: OVER.has(sub.status) ? 'cancelled' : sub.status,
    renewalDate: periodEnd ?? profile?.renewalDate ?? null,
    updatedAt: new Date(),
  }).where(eq(profiles.id, userId))
  return sub.status
}

/**
 * A web plan whose renewal date has passed: ask Razorpay before taking Pro away,
 * in case a renewal webhook was missed. One-time purchases simply end.
 * Returns the profile as it stands afterwards.
 */
export async function refreshLapsedWebPlan(profile: Profile | undefined): Promise<Profile | undefined> {
  if (!profile || profile.plan !== 'pro' || !isWebPlan(profile.planId) || hasPro(profile)) return profile
  const d = createDb()
  try {
    if (profile.subscriptionId) await syncRazorpaySubscription(profile.subscriptionId)
    else {
      await d.update(profiles).set({ plan: 'free', subscriptionStatus: 'expired', updatedAt: new Date() })
        .where(eq(profiles.id, profile.id))
    }
  } catch (error) {
    console.error('[billing] refresh failed', error instanceof Error ? error.message : error)
    return profile
  }
  const [fresh] = await d.select().from(profiles).where(eq(profiles.id, profile.id)).limit(1)
  return fresh
}

/** The user's profile, with a lapsed web plan checked against Razorpay first. */
export async function currentProfile(userId: string) {
  const [profile] = await createDb().select().from(profiles).where(eq(profiles.id, userId)).limit(1)
  return refreshLapsedWebPlan(profile)
}
