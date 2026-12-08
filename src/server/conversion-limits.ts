import { randomUUID } from 'crypto'
import { neon } from '@neondatabase/serverless'

// ── Limits ──────────────────────────────────────────────────────────────────
// Pages per file (sheets for Excel jobs), inclusive.
export const FREE_MAX_PAGES_PER_FILE = 5
export const PRO_MAX_PAGES_PER_FILE = 15
// Pages all Pro users together may convert per calendar month (UTC).
export const PRO_MONTHLY_PAGE_POOL = Number(process.env.PRO_MONTHLY_PAGE_POOL) || 5000
// Free conversions (one per file):
//  - signed-out visitors: per IP (hashed) per rolling 24 hours;
//  - signed-in free accounts: in total, minus what the same IP converted
//    signed out in the 24 hours before the account was created.
// The browser reads these through /api/jobs/usage; the server enforces them.
export const GUEST_CONVERSIONS_PER_DAY =
  Number(process.env.FREE_CONVERSION_LIMIT || process.env.VITE_FREE_CONVERSION_LIMIT) || 3
export const ACCOUNT_FREE_CONVERSIONS =
  Number(process.env.FREE_CONVERSION_LIMIT_AUTH || process.env.VITE_FREE_CONVERSION_LIMIT_AUTH) || 5
// Hashed IPs are only needed for the 24-hour window and the sign-up check;
// they are cleared from older rows. The privacy policy states this period.
const GUEST_KEY_RETENTION_DAYS = 30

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
type Sql = ReturnType<typeof db>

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

interface JobStatusResponse {
  job_id: string
  status: string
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

function parseJobIds(jobIds: unknown): string[] | null {
  if (
    !Array.isArray(jobIds) ||
    jobIds.length === 0 ||
    jobIds.length > MAX_JOBS_PER_REQUEST ||
    !jobIds.every((id) => typeof id === 'string' && JOB_ID.test(id))
  ) {
    return null
  }
  return [...new Set(jobIds as string[])]
}

// ── Tables ──────────────────────────────────────────────────────────────────
// Same as migrations 0004 to 0006. Created on first use so a deployment works
// even before those migrations have been run against its database.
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
  `CREATE TABLE IF NOT EXISTS free_allowance (
     user_id text PRIMARY KEY NOT NULL,
     guest_used integer DEFAULT 0 NOT NULL,
     created_at timestamp DEFAULT now() NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS app_flags (
     name text PRIMARY KEY NOT NULL,
     done_at timestamp DEFAULT now() NOT NULL)`,
]
// The rest of migration 0005. Only run when guest_key is missing: ALTER TABLE
// locks the table even when IF NOT EXISTS makes it a no-op.
const MIGRATION_0005 = [
  `ALTER TABLE page_usage ADD COLUMN IF NOT EXISTS guest_key text`,
  `CREATE INDEX IF NOT EXISTS page_usage_guest_key_created_at_idx ON page_usage (guest_key, created_at)`,
  `CREATE INDEX IF NOT EXISTS page_usage_user_id_idx ON page_usage (user_id)`,
  // Accounts' conversions from before page_usage existed count towards their
  // free conversions: one row per conversion that didn't fail.
  `INSERT INTO page_usage (id, user_id, guest_key, plan, pages, job_ids, month, created_at)
   SELECT 'legacy-' || c.id, c.user_id, NULL, 'free', 0, 'legacy-' || c.id,
          to_char(COALESCE(c.created_at, 'epoch'::timestamp), 'YYYY-MM'), COALESCE(c.created_at, 'epoch'::timestamp)
   FROM conversions c
   WHERE c.user_id IS NOT NULL AND c.status <> 'failed'
     AND COALESCE(c.created_at, 'epoch'::timestamp) < COALESCE(
       (SELECT min(created_at) FROM page_usage WHERE id NOT LIKE 'legacy-%'),
       now() - interval '10 minutes')
   ON CONFLICT (id) DO NOTHING`,
]
// Migration 0006, once: profiles.conversion_count was never kept up to date;
// fill it from the conversions already logged in page_usage (never lowering
// it). The app_flags row makes it run only once, even with concurrent starts.
const BACKFILL_FLAG = '0006_conversion_count'
const BACKFILL_0006 = `
  WITH flag AS (
    INSERT INTO app_flags (name) VALUES ('${BACKFILL_FLAG}') ON CONFLICT (name) DO NOTHING RETURNING name),
  used AS (
    SELECT user_id, SUM(array_length(string_to_array(job_ids, ','), 1))::int AS n
    FROM page_usage WHERE user_id IS NOT NULL AND job_ids <> '' GROUP BY user_id)
  INSERT INTO profiles (id, conversion_count, updated_at)
  SELECT used.user_id, used.n, now() FROM used, flag
  ON CONFLICT (id) DO UPDATE
    SET conversion_count = GREATEST(COALESCE(profiles.conversion_count, 0), EXCLUDED.conversion_count), updated_at = now()`
let quotaTablesReady: Promise<void> | null = null
function ensureQuotaTables(sql: Sql): Promise<void> {
  quotaTablesReady ??= (async () => {
    for (const statement of QUOTA_TABLES) await sql.query(statement)
    const [column] = await sql`
      SELECT 1 AS present FROM information_schema.columns
      WHERE table_schema = current_schema() AND table_name = 'page_usage' AND column_name = 'guest_key'`
    if (!column) for (const statement of MIGRATION_0005) await sql.query(statement)
    const [backfilled] = await sql`SELECT 1 AS done FROM app_flags WHERE name = ${BACKFILL_FLAG}`
    if (!backfilled) await sql.query(BACKFILL_0006)
    // Once per server instance: drop hashed IPs past the retention period.
    await sql`
      UPDATE page_usage SET guest_key = NULL
      WHERE guest_key IS NOT NULL AND created_at < now() - make_interval(days => ${GUEST_KEY_RETENTION_DAYS})`.catch((err) =>
      console.error('[jobs] guest key cleanup failed', err)
    )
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

// ── Free conversions ────────────────────────────────────────────────────────

/**
 * Fixes an account's free allowance the first time it is needed: the IP's
 * signed-out conversions in the 24 hours before the account was created are
 * subtracted, so converting as a guest and then signing up doesn't reset the
 * count. Later calls change nothing.
 */
async function ensureAllowance(sql: Sql, userId: string, guestKey: string): Promise<void> {
  const snapshot = (createdAt: ReturnType<Sql>) => sql`
    WITH ref AS (SELECT COALESCE((${createdAt}), now()) AS at)
    INSERT INTO free_allowance (user_id, guest_used)
    SELECT ${userId}, LEAST(${ACCOUNT_FREE_CONVERSIONS},
             COALESCE(SUM(array_length(string_to_array(p.job_ids, ','), 1)), 0))
    FROM ref LEFT JOIN page_usage p
      ON p.user_id IS NULL AND p.guest_key = ${guestKey}
     AND p.created_at > ref.at - interval '24 hours' AND p.created_at <= ref.at
    ON CONFLICT (user_id) DO NOTHING`
  try {
    await snapshot(sql`SELECT "createdAt" FROM neon_auth."user" WHERE id = ${userId}`)
  } catch (err) {
    // Without the auth schema (e.g. a local database), use the current time.
    console.error('[jobs] account creation time lookup failed', err)
    await snapshot(sql`SELECT NULL::timestamptz`)
  }
}

export interface FreeUsage {
  used: number
  limit: number
  remaining: number
}

/** Free conversions used and allowed for the caller, as the server counts them. */
export async function getFreeUsage(userId: string | null, guestKey: string): Promise<FreeUsage> {
  const sql = db()
  await ensureQuotaTables(sql)
  let used: number
  let limit: number
  if (userId) {
    await ensureAllowance(sql, userId, guestKey)
    const [row] = await sql`
      SELECT
        (SELECT COALESCE(SUM(array_length(string_to_array(job_ids, ','), 1)), 0) FROM page_usage
          WHERE user_id = ${userId} AND plan = 'free')::int AS used,
        (${ACCOUNT_FREE_CONVERSIONS} - COALESCE((SELECT guest_used FROM free_allowance WHERE user_id = ${userId}), 0))::int AS lim`
    used = Number(row?.used ?? 0)
    limit = Number(row?.lim ?? ACCOUNT_FREE_CONVERSIONS)
  } else {
    const [row] = await sql`
      SELECT COALESCE(SUM(array_length(string_to_array(job_ids, ','), 1)), 0)::int AS used FROM page_usage
      WHERE user_id IS NULL AND guest_key = ${guestKey} AND created_at > now() - interval '24 hours'`
    used = Number(row?.used ?? 0)
    limit = GUEST_CONVERSIONS_PER_DAY
  }
  return { used, limit, remaining: Math.max(0, limit - used) }
}

/**
 * Records a free batch in page_usage only if it fits the free limit (see
 * above). The advisory lock makes concurrent requests from the same caller
 * queue, so opening several tabs at once can't overdraw the limit. Returns
 * the row id, or null when the batch doesn't fit.
 */
async function reserveFreeConversions(
  sql: Sql,
  { userId, guestKey, ids, pages, month }: { userId: string | null; guestKey: string; ids: string[]; pages: number; month: string }
): Promise<string | null> {
  const id = randomUUID()
  const jobIds = ids.join(',')
  const lockKey = userId ? `free-user:${userId}` : `free-guest:${guestKey}`
  if (userId) await ensureAllowance(sql, userId, guestKey)
  const insert = userId
    ? sql`
        INSERT INTO page_usage (id, user_id, guest_key, plan, pages, job_ids, month)
        SELECT ${id}, ${userId}, NULL, 'free', ${pages}, ${jobIds}, ${month}
        WHERE (SELECT COALESCE(SUM(array_length(string_to_array(job_ids, ','), 1)), 0) FROM page_usage
               WHERE user_id = ${userId} AND plan = 'free') + ${ids.length}
              <= ${ACCOUNT_FREE_CONVERSIONS} - COALESCE((SELECT guest_used FROM free_allowance WHERE user_id = ${userId}), 0)
        RETURNING id`
    : sql`
        INSERT INTO page_usage (id, user_id, guest_key, plan, pages, job_ids, month)
        SELECT ${id}, NULL, ${guestKey}, 'free', ${pages}, ${jobIds}, ${month}
        WHERE (SELECT COALESCE(SUM(array_length(string_to_array(job_ids, ','), 1)), 0) FROM page_usage
               WHERE user_id IS NULL AND guest_key = ${guestKey}
                 AND created_at > now() - interval '24 hours') + ${ids.length} <= ${GUEST_CONVERSIONS_PER_DAY}
        RETURNING id`
  const [, inserted] = await sql.transaction([sql`SELECT pg_advisory_xact_lock(hashtext(${lockKey}))`, insert])
  return inserted.length ? id : null
}

// ── Conversion count ────────────────────────────────────────────────────────
// profiles.conversion_count: every conversion a signed-in user started that
// didn't fail (free and Pro). Raised when jobs start, lowered when a failed
// job is refunded, so it doesn't depend on history or R2 storage succeeding.

/** CTE that lowers conversion_count by `countColumn` per user_id of `source`. */
function lowerConversionCounts(sql: Sql, source: 'updated' | 'refunded', countColumn: 'n') {
  return sql.unsafe(`
      lowered AS (
        UPDATE profiles pr SET conversion_count = GREATEST(0, COALESCE(pr.conversion_count, 0) - s.n), updated_at = now()
        FROM (SELECT user_id, SUM(${countColumn})::int AS n FROM ${source} WHERE user_id IS NOT NULL GROUP BY user_id) s
        WHERE pr.id = s.user_id)`)
}

async function raiseConversionCount(sql: Sql, userId: string, n: number): Promise<void> {
  await sql`
    INSERT INTO profiles (id, conversion_count, updated_at) VALUES (${userId}, ${n}, now())
    ON CONFLICT (id) DO UPDATE
      SET conversion_count = COALESCE(profiles.conversion_count, 0) + EXCLUDED.conversion_count, updated_at = now()`.catch((err) =>
    console.error('[jobs/start] conversion count update failed', err)
  )
}

/**
 * Gives back what jobs that failed while converting used: free conversions,
 * Pro pages to the monthly pool (to the month they were taken from), and the
 * account's conversion_count. Each
 * job is checked with the conversion API, so only jobs that really failed (and
 * so produced no file) are refunded; the job ids themselves identify the batch.
 * Each job is refunded once: its id is removed from the log as it is refunded.
 */
export async function refundFailedJobs(jobIds: unknown): Promise<{ ok: boolean; refunded: number }> {
  const ids = parseJobIds(jobIds)
  if (!ids) return { ok: false, refunded: 0 }

  const statuses = await Promise.all(
    ids.map((id) =>
      conversionApi<JobStatusResponse>(`/status/${encodeURIComponent(id)}`)
        .then((res) => (res.status === 'failed' ? id : null))
        .catch(() => null)
    )
  )
  const failed = statuses.filter((id): id is string => id !== null)
  if (!failed.length) return { ok: true, refunded: 0 }

  const sql = db()
  await ensureQuotaTables(sql)
  const [freeRows, , proRows] = await sql.transaction([
    sql`
      WITH hit AS (
        SELECT id, job_ids AS old FROM page_usage
        WHERE plan = 'free' AND string_to_array(job_ids, ',') && ${failed}::text[]
        FOR UPDATE),
      updated AS (
        UPDATE page_usage p
        SET job_ids = array_to_string(ARRAY(
              SELECT j FROM unnest(string_to_array(hit.old, ',')) AS j
              WHERE NOT (j = ANY(${failed}::text[]))), ',')
        FROM hit WHERE p.id = hit.id
        RETURNING p.user_id, (SELECT count(*) FROM unnest(string_to_array(hit.old, ',')) AS j
                              WHERE j = ANY(${failed}::text[]))::int AS n),
      ${lowerConversionCounts(sql, 'updated', 'n')}
      SELECT n FROM updated`,
    sql`DELETE FROM page_usage WHERE plan = 'free' AND job_ids = ''`,
    // Pro rows hold one job each (older ones a whole batch: those are refunded
    // only when every job in them failed, as their pages aren't split by job).
    sql`
      WITH refunded AS (
        DELETE FROM page_usage
        WHERE plan = 'pro' AND string_to_array(job_ids, ',') <@ ${failed}::text[]
        RETURNING user_id, month, pages, job_ids,
                  array_length(string_to_array(job_ids, ','), 1) AS n),
      per_month AS (SELECT month, SUM(pages)::int AS pages FROM refunded GROUP BY month),
      pool AS (
        UPDATE page_quota q SET pro_pages = GREATEST(0, q.pro_pages - m.pages), updated_at = now()
        FROM per_month m WHERE q.month = m.month),
      ${lowerConversionCounts(sql, 'refunded', 'n')}
      SELECT job_ids FROM refunded`,
  ])
  const refunded =
    freeRows.reduce((sum, row) => sum + Number(row.n), 0) +
    proRows.reduce((sum, row) => sum + String(row.job_ids).split(',').length, 0)
  return { ok: true, refunded }
}

// ── Starting jobs ───────────────────────────────────────────────────────────

export type StartJobsResult =
  | { ok: true; plan: 'free' | 'pro'; pages: number }
  | {
      ok: false
      status: number
      code: 'invalid_request' | 'file_page_limit' | 'monthly_pool_exhausted' | 'free_limit_reached' | 'start_failed'
      error: string
      jobs?: { job_id: string; count: number }[]
    }

/**
 * Starts uploaded conversion jobs only if they fit the caller's plan:
 *  - each file has at most 5 pages (free) or 15 pages (Pro);
 *  - free callers have conversions left, reserved atomically;
 *  - Pro pages fit in the site-wide monthly pool, reserved atomically.
 * Jobs that are rejected are cancelled so their uploads are deleted.
 */
export async function startJobsWithLimits(
  jobIds: unknown,
  userId: string | null,
  guestKey: string
): Promise<StartJobsResult> {
  const ids = parseJobIds(jobIds)
  if (!ids) return { ok: false, status: 400, code: 'invalid_request', error: 'Invalid job ids.' }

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

  // Free batches are logged up front: the log row is the reservation.
  let freeUsageId: string | null = null
  if (!pro) {
    try {
      freeUsageId = await reserveFreeConversions(sql, { userId, guestKey, ids, pages, month })
    } catch (err) {
      await cancelJobs(ids)
      throw err
    }
    if (!freeUsageId) {
      await cancelJobs(ids)
      return {
        ok: false,
        status: 403,
        code: 'free_limit_reached',
        error: userId
          ? 'You have used all your free conversions. Upgrade to Pro to continue converting.'
          : `You have used your ${GUEST_CONVERSIONS_PER_DAY} free conversions for today. Sign in to unlock more, or try again in 24 hours.`,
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
    // Jobs that did start would otherwise run without being counted.
    await cancelJobs(ids)
    if (pro) {
      await sql`UPDATE page_quota SET pro_pages = GREATEST(0, pro_pages - ${pages}), updated_at = now() WHERE month = ${month}`
    } else if (freeUsageId) {
      await sql`DELETE FROM page_usage WHERE id = ${freeUsageId}`.catch((err) =>
        console.error('[jobs/start] free reservation release failed', err)
      )
    }
    const reason = started?.jobs.find((job) => job.error)?.error
    return { ok: false, status: 409, code: 'start_failed', error: reason ? `Could not start conversion: ${reason}` : 'Could not start conversion.' }
  }

  if (pro) {
    // One row per job, so a job that fails can give its own pages back.
    await sql`
      INSERT INTO page_usage (id, user_id, plan, pages, job_ids, month)
      SELECT gen_random_uuid()::text, ${userId}, 'pro', j.pages, j.job_id, ${month}
      FROM unnest(${plan.jobs.map((job) => job.job_id)}::text[], ${plan.jobs.map((job) => job.count)}::int[]) AS j(job_id, pages)`.catch(
      (err) => console.error('[jobs/start] usage log failed', err)
    )
  }
  if (userId) await raiseConversionCount(sql, userId, ids.length)

  return { ok: true, plan: pro ? 'pro' : 'free', pages }
}
