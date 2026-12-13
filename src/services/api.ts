import axios, { AxiosError, AxiosProgressEvent } from 'axios'
import { withAuth } from '../lib/auth-http'
import { askForPasswords, canAskForPasswords } from './pdfPassword'

// Call the Python API directly from the browser. Routing uploads through the
// /api/python/* Vercel proxy capped request bodies at ~4.5 MB (a hard Vercel
// platform limit), which returned 413 for any file over ~5 MB regardless of plan.
// The Python backend must allow this site's origin in its CORS allowlist.
const API_URL = import.meta.env.VITE_PYTHON_API_URL || 'https://api.excelfrompdf.com/api'

const apiClient = axios.create({
  baseURL: API_URL,
  // Generous timeout: large pro uploads (up to 50 MB) on slow links need time.
  timeout: 300000,
})

// This site's own API (Vercel functions). Starting jobs goes through it so page
// limits and the monthly Pro page pool are enforced on the server.
const appClient = withAuth(axios.create({
  baseURL: import.meta.env.VITE_LOCAL_API_URL || (typeof window !== 'undefined' ? window.location.origin : ''),
  timeout: 30000,
}))

// ---------------------------------------------------------------------------
// API shapes (observed from the live API; the OpenAPI spec leaves them untyped)
// ---------------------------------------------------------------------------

export type JobStatus = 'awaiting_confirmation' | 'queued' | 'processing' | 'done' | 'failed' | 'cancelled'
export type PlanTier = 'free' | 'paid'
export type SheetMode = 'single' | 'multiple'

interface UploadedJob {
  job_id: string
  filename?: string
  status: JobStatus
  progress?: number
  plan?: PlanTier
}

interface UploadResponse {
  jobs: UploadedJob[]
}

interface StatusResponse {
  job_id: string
  status: JobStatus
  progress?: number
  error?: string | null
  plan?: PlanTier
}

interface OverallStatusResponse {
  status: 'queued' | 'processing' | 'done' | 'failed'
  progress?: number
  total_files?: number
  completed_files?: number
  details?: { job_id: string; status: JobStatus; progress?: number }[]
}


interface JobActionResponse {
  action: 'start' | 'cancel'
  jobs: { job_id: string; status?: JobStatus; plan?: PlanTier; error?: string }[]
}

export interface ConversionResult {
  jobId: string
  blob: Blob
}

export type ProgressFn = (pct: number) => void

export type PlanLimitCode = 'file_page_limit' | 'monthly_pool_exhausted' | 'free_limit_reached'
const PLAN_LIMIT_CODES: readonly string[] = ['file_page_limit', 'monthly_pool_exhausted', 'free_limit_reached']

/**
 * Thrown when the server refuses to start jobs: a file has more pages than the
 * user's plan allows, the free conversions are used up, or the monthly Pro
 * page pool is used up. The uploads have already been cancelled.
 */
export class PlanLimitError extends Error {
  readonly code: PlanLimitCode

  constructor(message: string, code: PlanLimitCode) {
    super(message)
    this.name = 'PlanLimitError'
    this.code = code
  }
}

// ---------------------------------------------------------------------------
// Job lifecycle: upload -> (awaiting_confirmation) -> plan check -> start -> poll -> download
// ---------------------------------------------------------------------------

const toJobIds = (jobs: { job_id: string }[]) => jobs.map((j) => j.job_id)

/** Asks this site's server to check limits and start the uploaded jobs. */
export const startJobs = async (jobIds: string[]): Promise<void> => {
  try {
    await appClient.post('/api/jobs/start', { job_ids: jobIds })
  } catch (err) {
    const data = err instanceof AxiosError ? (err.response?.data as { code?: string; error?: string } | undefined) : undefined
    if (data?.error && data.code && PLAN_LIMIT_CODES.includes(data.code)) {
      throw new PlanLimitError(data.error, data.code as PlanLimitCode)
    }
    if (data?.error) throw new Error(data.error)
    throw err
  }
}

export interface FreeUsage {
  used: number
  limit: number
  remaining: number
}

/** Free conversions used and allowed, as the server counts them (by account, or by IP when signed out). */
export const getFreeUsage = async (): Promise<FreeUsage> => {
  const { data } = await appClient.get<FreeUsage>('/api/jobs/usage')
  return data
}

/** Gives back the free conversions of jobs that failed while converting (the server checks they did). */
const refundFailedJobs = async (jobIds: string[]): Promise<void> => {
  await appClient.post('/api/jobs/refund', { job_ids: jobIds })
}

export const cancelJobs = async (jobIds: string[]): Promise<void> => {
  if (!jobIds.length) return
  await apiClient.post<JobActionResponse>('/jobs/cancel', { job_ids: jobIds })
}

const describeApiError = (err: unknown): Error => {
  if (err instanceof PlanLimitError) return err
  if (err instanceof AxiosError) {
    const detail = (err.response?.data as { detail?: unknown } | undefined)?.detail
    if (typeof detail === 'string') return new Error(detail)
    if (Array.isArray(detail) && detail[0]?.msg) return new Error(String(detail[0].msg))
    if (!err.response) return new Error('Could not reach the conversion server. Check your connection and try again.')
    return new Error(`Conversion server error (${err.response.status}).`)
  }
  return err instanceof Error ? err : new Error('Conversion failed')
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const PASSWORD_CODES = ['password_required', 'password_incorrect']
type PasswordDetail = { code?: string; files?: string[]; message?: string }

/**
 * Uploads the files. A locked PDF comes back as "password required" (or
 * "password incorrect") naming the files: ask for their passwords and send
 * the same upload again with them, until it goes through or the person
 * cancels. A PDF that only restricts copying is unlocked by the server
 * without asking.
 */
async function uploadFiles(
  endpoint: string,
  formData: FormData,
  onUploadProgress: (e: AxiosProgressEvent) => void,
): Promise<UploadResponse> {
  const passwords: Record<string, string> = {}
  for (let attempt = 0; ; attempt++) {
    try {
      const { data } = await apiClient.post<UploadResponse>(endpoint, formData, { onUploadProgress })
      return data
    } catch (err) {
      const detail = err instanceof AxiosError
        ? (err.response?.data as { detail?: PasswordDetail } | undefined)?.detail
        : undefined
      if (!detail?.code || !PASSWORD_CODES.includes(detail.code)) throw err
      const message = detail.message || 'This PDF is password-protected.'
      if (!canAskForPasswords() || attempt >= 5) throw new Error(message)
      const answer = await askForPasswords({ files: detail.files ?? [], wrong: detail.code === 'password_incorrect' })
      if (!answer) throw new Error('Not converted: the PDF needs its password.')
      Object.assign(passwords, answer)
      formData.set('passwords', JSON.stringify(passwords))
    }
  }
}

interface RunJobsConfig {
  endpoint: string
  formData: FormData
  onProgress: ProgressFn
  /** Progress budget (0-100) for each phase. */
  uploadShare?: number
  pollShare?: number
  pollIntervalMs?: number
  maxPolls?: number
}

async function runJobs({
  endpoint,
  formData,
  onProgress,
  uploadShare = 10,
  pollShare = 75,
  pollIntervalMs = 500,
  maxPolls = 600,
}: RunJobsConfig): Promise<ConversionResult[]> {
  let jobIds: string[] = []
  let started = false

  try {
    const uploadData = await uploadFiles(endpoint, formData, (e: AxiosProgressEvent) =>
      onProgress(Math.round((e.loaded * uploadShare) / (e.total ?? e.loaded))))

    const jobs = uploadData?.jobs
    if (!jobs?.length) throw new Error('No jobs created')
    jobIds = toJobIds(jobs)
    onProgress(uploadShare)

    // Jobs wait for confirmation. The server checks page limits and the
    // monthly Pro pool, then starts them (or cancels them and says why).
    if (jobs.some((j) => j.status === 'awaiting_confirmation')) {
      await startJobs(jobIds)
    }
    started = true

    const jobIdsParam = jobIds.join(',')
    for (let i = 0; ; i++) {
      await sleep(pollIntervalMs)
      const { data } = await apiClient.get<OverallStatusResponse>('/overall-status', {
        params: { job_ids: jobIdsParam },
      })
      onProgress(uploadShare + Math.round((data.progress ?? 0) * (pollShare / 100)))
      if (data.status === 'done') break
      if (data.status === 'failed') {
        const failedId = data.details?.find((d) => d.status === 'failed')?.job_id
        let reason = ''
        if (failedId) {
          const { data: st } = await apiClient.get<StatusResponse>(`/status/${failedId}`).catch(() => ({ data: null }))
          reason = st?.error ?? ''
        }
        throw new Error(reason ? `Conversion failed: ${reason}` : 'One or more conversions failed')
      }
      if (i >= maxPolls - 1) throw new Error('Conversion timed out. Please try again.')
    }

    const base = uploadShare + pollShare
    onProgress(base)
    let downloaded = 0
    const results = await Promise.all(
      jobIds.map(async (jobId) => {
        const res = await apiClient.get<Blob>(`/download/${jobId}`, { responseType: 'blob' })
        downloaded += 1
        onProgress(base + Math.round((downloaded / jobIds.length) * (100 - base)))
        return { jobId, blob: res.data }
      })
    )
    onProgress(100)
    return results
  } catch (err) {
    // Free the server-side uploads of jobs that never started; for jobs that
    // started, get back the free conversions of any that failed.
    if (jobIds.length && !started) await cancelJobs(jobIds).catch(() => {})
    if (jobIds.length && started) await refundFailedJobs(jobIds).catch(() => {})
    throw describeApiError(err)
  }
}

function filesForm(files: File[]): FormData {
  const formData = new FormData()
  for (const file of files) formData.append('files', file)
  return formData
}

const convertFiles = (endpoint: string, files: File[], onProgress: ProgressFn) =>
  runJobs({ endpoint, formData: filesForm(files), onProgress })

export const pdfService = {
  convertPdfToExcel: (
    files: File[],
    onProgress: ProgressFn = () => {},
    options?: { sheetMode?: SheetMode }
  ) =>
    convertFiles(
      `/convertexcel?sheet_mode=${options?.sheetMode ?? 'multiple'}`,
      files,
      onProgress
    ),

  autoCorrectPdf: (files: File[], onProgress: ProgressFn = () => {}) =>
    convertFiles('/autocorrect', files, onProgress),

  autoDeskewPdf: (files: File[], onProgress: ProgressFn = () => {}) =>
    convertFiles('/deskew', files, onProgress),

  excelToPdf: (files: File[], onProgress: ProgressFn = () => {}) =>
    convertFiles('/exceltopdf', files, onProgress),

  pdfToWord: (files: File[], onProgress: ProgressFn = () => {}) =>
    convertFiles('/convertword', files, onProgress),

  wordToPdf: (files: File[], onProgress: ProgressFn = () => {}) =>
    convertFiles('/wordtopdf', files, onProgress),

  async splitExcel(
    file: File,
    sheetIndex = 1,
    columnIndex = 4,
    onProgress: ProgressFn = () => {}
  ): Promise<ConversionResult> {
    const formData = new FormData()
    formData.append('files', file)
    formData.append('sheet_index', String(sheetIndex))
    formData.append('target_column_index', String(columnIndex))

    const [result] = await runJobs({
      endpoint: '/splitexcel',
      formData,
      onProgress,
      uploadShare: 20,
      pollShare: 75,
      pollIntervalMs: 1000,
      maxPolls: 300,
    })
    return result
  },
}

export const checkHealth = async (): Promise<boolean> => {
  try {
    const res = await apiClient.get('/health')
    return res.status === 200
  } catch {
    return false
  }
}

export const downloadBlob = (blob: Blob, fileName: string): void => {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

export default pdfService
