import { randomUUID } from 'crypto'
import { neon } from '@neondatabase/serverless'

// ── Limits ──────────────────────────────────────────────────────────────────
// Pages per file (sheets for Excel jobs), inclusive.
export const FREE_MAX_PAGES_PER_FILE = 5
export const PRO_MAX_PAGES_PER_FILE = 15
// Pages all Pro users together may convert per calendar month (UTC).
export const PRO_MONTHLY_PAGE_POOL = Number(process.env.PRO_MONTHLY_PAGE_POOL) || 5000

const MAX_JOBS_PER_REQUEST = 20
const JOB_ID = /^[A-Za-z0-9_-]{1,64}$/

function conversionApiUrl() {
  return (process.env.CONVERSION_API_URL || 'https://api.excelfrompdf.com/api').replace(/\/$/, '')
}

function db() {
  const raw = process.env.DATABASE_URL
  if (!raw) throw new Error('DATABASE_URL env var is not set')
  const url = new URL(raw)
  url.searchParams.delete('channel_binding')
  return neon(url.toString())
}

interface PlanJob {
  job_id: string
  job_type: string
  unit: 'pages' | 'sheets'
  count: number
}

interface PlanResponse {
  jobs: PlanJob[]
  errors: unknown[]
}

interface JobActionResponse {
  jobs: { job_id: string; status?: string; error?: string }[]
}

// Calls the Python conversion API. Starting jobs sends the shared secret, which
// the API requires so that only this server can start (and pay for) jobs.
async function conversionApi<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${conversionApiUrl()}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Secret': process.env.INTERNAL_API_SECRET || '',
      ...init?.headers,
    },
  })
  if (!res.ok) throw new Error(`Conversion API ${path} returned ${res.status}`)
  return res.json() as Promise<T>
}

const cancelJobs = (jobIds: string[]) =>
  conversionApi('/jobs/cancel', { method: 'POST', body: JSON.stringify({ job_ids: jobIds }) }).catch((err) =>
    console.error('[jobs/start] cancel failed', err)
  )

// Same tables as migration 0004. Created on first use so a deployment works
// even before that migration has been run against its database.
const QUOTA_TABLES = [
  `CREATE TABLE IF NOT EXISTS page_quota (
     month text PRIMARY KEY NOT NULL,
     pro_pages integer DEFAULT 0 NOT NULL,
     updated_at timestamp DEFAULT now() NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS page_usage (
     id text PRIMARY KEY NOT NULL,
     user_id text,
     plan text NOT NULL,
     pages integer NOT NULL,
     job_ids text NOT NULL,
     month text NOT NULL,
     created_at timestamp DEFAULT now() NOT NULL)`,
]
let quotaTablesReady: Promise<void> | null = null
function ensureQuotaTables(sql: ReturnType<typeof db>): Promise<void> {
  quotaTablesReady ??= (async () => {
    for (const statement of QUOTA_TABLES) await sql.query(statement)
  })().catch((err) => {
    quotaTablesReady = null
    throw err
  })
  return quotaTablesReady
}

export async function isProUser(userId: string): Promise<boolean> {
  const [row] = await db()`
    SELECT EXISTS (SELECT 1 FROM profiles WHERE id = ${userId} AND plan = 'pro')
        OR EXISTS (SELECT 1 FROM payments WHERE user_id = ${userId} AND status = 'paid') AS pro`
  return row?.pro === true
}

export type StartJobsResult =
  | { ok: true; plan: 'free' | 'pro'; pages: number }
  | {
      ok: false
      status: number
      code: 'invalid_request' | 'file_page_limit' | 'monthly_pool_exhausted' | 'start_failed'
      error: string
      jobs?: { job_id: string; count: number }[]
    }

/**
 * Starts uploaded conversion jobs only if they fit the caller's plan:
 *  - each file has at most 5 pages (free) or 15 pages (Pro);
 *  - Pro pages fit in the site-wide monthly pool, reserved atomically.
 * Jobs that are rejected are cancelled so their uploads are deleted.
 */
export async function startJobsWithLimits(jobIds: unknown, userId: string | null): Promise<StartJobsResult> {
  if (
    !Array.isArray(jobIds) ||
    jobIds.length === 0 ||
    jobIds.length > MAX_JOBS_PER_REQUEST ||
    !jobIds.every((id) => typeof id === 'string' && JOB_ID.test(id))
  ) {
    return { ok: false, status: 400, code: 'invalid_request', error: 'Invalid job ids.' }
  }
  const ids = [...new Set(jobIds as string[])]

  const pro = userId ? await isProUser(userId) : false
  const limit = pro ? PRO_MAX_PAGES_PER_FILE : FREE_MAX_PAGES_PER_FILE

  const plan = await conversionApi<PlanResponse>(`/plan?job_ids=${encodeURIComponent(ids.join(','))}`)
  if (plan.errors?.length || plan.jobs.length !== ids.length) {
    await cancelJobs(ids)
    return { ok: false, status: 400, code: 'invalid_request', error: 'Some uploads could not be found. Please upload again.' }
  }

  const tooLong = plan.jobs.filter((job) => job.count > limit)
  if (tooLong.length) {
    await cancelJobs(ids)
    const longest = Math.max(...tooLong.map((job) => job.count))
    return {
      ok: false,
      status: 403,
      code: 'file_page_limit',
      error: pro
        ? `Each file can have up to ${PRO_MAX_PAGES_PER_FILE} pages; one of yours has ${longest}. Split it into smaller files and try again.`
        : `Free conversions are limited to ${FREE_MAX_PAGES_PER_FILE} pages per file; one of yours has ${longest}. Upgrade to Pro for files up to ${PRO_MAX_PAGES_PER_FILE} pages.`,
      jobs: tooLong.map(({ job_id, count }) => ({ job_id, count })),
    }
  }

  const pages = plan.jobs.reduce((sum, job) => sum + job.count, 0)
  const month = new Date().toISOString().slice(0, 7)
  const sql = db()
  await ensureQuotaTables(sql)

  if (pro) {
    // One statement: the row lock makes concurrent reservations queue, so the
    // pool can never be overdrawn. No row returned means it doesn't fit.
    const reserved = pages <= PRO_MONTHLY_PAGE_POOL
      ? await sql`
          INSERT INTO page_quota (month, pro_pages) VALUES (${month}, ${pages})
          ON CONFLICT (month) DO UPDATE
            SET pro_pages = page_quota.pro_pages + EXCLUDED.pro_pages, updated_at = now()
            WHERE page_quota.pro_pages + EXCLUDED.pro_pages <= ${PRO_MONTHLY_PAGE_POOL}
          RETURNING pro_pages`
      : []
    if (!reserved.length) {
      await cancelJobs(ids)
      return {
        ok: false,
        status: 403,
        code: 'monthly_pool_exhausted',
        error: "This month's Pro conversion capacity has been used up. It resets on the 1st of next month.",
      }
    }
  }

  let started: JobActionResponse | null = null
  try {
    started = await conversionApi<JobActionResponse>('/jobs/start', { method: 'POST', body: JSON.stringify({ job_ids: ids }) })
  } catch (err) {
    console.error('[jobs/start] start failed', err)
  }
  const failed = !started || started.jobs.some((job) => job.error)
  if (failed) {
    if (pro) {
      await sql`UPDATE page_quota SET pro_pages = GREATEST(0, pro_pages - ${pages}), updated_at = now() WHERE month = ${month}`
    }
    const reason = started?.jobs.find((job) => job.error)?.error
    return { ok: false, status: 409, code: 'start_failed', error: reason ? `Could not start conversion: ${reason}` : 'Could not start conversion.' }
  }

  await sql`
    INSERT INTO page_usage (id, user_id, plan, pages, job_ids, month)
    VALUES (${randomUUID()}, ${userId}, ${pro ? 'pro' : 'free'}, ${pages}, ${ids.join(',')}, ${month})`.catch((err) =>
    console.error('[jobs/start] usage log failed', err)
  )

  return { ok: true, plan: pro ? 'pro' : 'free', pages }
}
