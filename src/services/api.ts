import axios, { AxiosError, AxiosProgressEvent } from 'axios'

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

export interface PlanResponse {
  jobs: { job_id: string; job_type: string; unit: 'pages' | 'sheets'; count: number }[]
  errors: unknown[]
  total_pages: number
  total_sheets: number
  total: number
  free_limit: number
  plan: PlanTier
  is_free: boolean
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

export interface ConvertOptions {
  /** When false, jobs the API prices as "paid" are cancelled instead of started. */
  allowPaid?: boolean
}

/**
 * Thrown when the uploaded files exceed the API's free page/sheet allowance and
 * the caller did not allow paid jobs. The uploads have already been cancelled.
 */
export class PlanLimitError extends Error {
  readonly plan: PlanResponse

  constructor(plan: PlanResponse) {
    const unit = plan.total_sheets > 0 && plan.total_pages === 0 ? 'sheets' : 'pages'
    super(
      `These files have ${plan.total} ${unit}; the free plan covers up to ${plan.free_limit}. ` +
        'Upgrade to Pro to convert larger files.'
    )
    this.name = 'PlanLimitError'
    this.plan = plan
  }
}

// ---------------------------------------------------------------------------
// Job lifecycle: upload -> (awaiting_confirmation) -> plan check -> start -> poll -> download
// ---------------------------------------------------------------------------

const toJobIds = (jobs: { job_id: string }[]) => jobs.map((j) => j.job_id)

export const getPlan = async (jobIds: string[]): Promise<PlanResponse> => {
  const { data } = await apiClient.get<PlanResponse>('/plan', { params: { job_ids: jobIds.join(',') } })
  return data
}

export const startJobs = async (jobIds: string[]): Promise<void> => {
  const { data } = await apiClient.post<JobActionResponse>('/jobs/start', { job_ids: jobIds })
  const failed = data.jobs.filter((j) => j.error)
  if (failed.length) throw new Error(`Could not start conversion: ${failed[0].error}`)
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

interface RunJobsConfig {
  endpoint: string
  formData: FormData
  onProgress: ProgressFn
  options?: ConvertOptions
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
  options,
  uploadShare = 10,
  pollShare = 75,
  pollIntervalMs = 500,
  maxPolls = 600,
}: RunJobsConfig): Promise<ConversionResult[]> {
  const { allowPaid = false } = options ?? {}
  let jobIds: string[] = []
  let started = false

  try {
    const { data: uploadData } = await apiClient.post<UploadResponse>(endpoint, formData, {
      onUploadProgress: (e: AxiosProgressEvent) =>
        onProgress(Math.round((e.loaded * uploadShare) / (e.total ?? e.loaded))),
    })

    const jobs = uploadData?.jobs
    if (!jobs?.length) throw new Error('No jobs created')
    jobIds = toJobIds(jobs)
    onProgress(uploadShare)

    // Jobs wait for confirmation. Check the combined plan before starting them,
    // so free users don't run conversions over the free page/sheet allowance.
    if (jobs.some((j) => j.status === 'awaiting_confirmation')) {
      if (!allowPaid) {
        const plan = await getPlan(jobIds)
        if (!plan.is_free) throw new PlanLimitError(plan)
      }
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
    // Free the server-side uploads of jobs that never started.
    if (jobIds.length && !started) await cancelJobs(jobIds).catch(() => {})
    throw describeApiError(err)
  }
}

function filesForm(files: File[]): FormData {
  const formData = new FormData()
  for (const file of files) formData.append('files', file)
  return formData
}

const convertFiles = (endpoint: string, files: File[], onProgress: ProgressFn, options?: ConvertOptions) =>
  runJobs({ endpoint, formData: filesForm(files), onProgress, options })

export const pdfService = {
  convertPdfToExcel: (
    files: File[],
    onProgress: ProgressFn = () => {},
    options?: ConvertOptions & { sheetMode?: SheetMode }
  ) =>
    convertFiles(
      `/convertexcel?sheet_mode=${options?.sheetMode ?? 'multiple'}`,
      files,
      onProgress,
      options
    ),

  autoCorrectPdf: (files: File[], onProgress: ProgressFn = () => {}, options?: ConvertOptions) =>
    convertFiles('/autocorrect', files, onProgress, options),

  autoDeskewPdf: (files: File[], onProgress: ProgressFn = () => {}, options?: ConvertOptions) =>
    convertFiles('/deskew', files, onProgress, options),

  excelToPdf: (files: File[], onProgress: ProgressFn = () => {}, options?: ConvertOptions) =>
    convertFiles('/exceltopdf', files, onProgress, options),

  pdfToWord: (files: File[], onProgress: ProgressFn = () => {}, options?: ConvertOptions) =>
    convertFiles('/convertword', files, onProgress, options),

  wordToPdf: (files: File[], onProgress: ProgressFn = () => {}, options?: ConvertOptions) =>
    convertFiles('/wordtopdf', files, onProgress, options),

  async splitExcel(
    file: File,
    sheetIndex = 1,
    columnIndex = 4,
    onProgress: ProgressFn = () => {},
    options?: ConvertOptions
  ): Promise<ConversionResult> {
    const formData = new FormData()
    formData.append('files', file)
    formData.append('sheet_index', String(sheetIndex))
    formData.append('target_column_index', String(columnIndex))

    const [result] = await runJobs({
      endpoint: '/splitexcel',
      formData,
      onProgress,
      options,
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
