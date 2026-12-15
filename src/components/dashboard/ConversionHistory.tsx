import { useState, useEffect, useCallback, useMemo, useRef, type ReactNode } from 'react'
import { createRealtimeClient, type RealtimeClient, type SealedLiveQuery } from '@neon/realtime/client'
import { RealtimeProvider, useLiveQuery } from '@neon/realtime-react'
import type { LiveConversionRow } from '../../server/realtime'
import { Download, RefreshCw, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { Skeleton } from '@/components/ui/skeleton'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import StatusBadge from '../shared/StatusBadge'
import { conversionService, r2Service, ConversionRecord } from '../../services/db'
import { useAuth } from '../../context/AuthContext'
import { formatDate, truncateFilename, formatFileSize } from '../../utils/helpers'
import { withExcelAdvertisingSuffix } from '../../utils/fileNames'
import toast from '../../lib/toast'

// Returns { expired, label } for a given expiresAt ISO string
function expiryInfo(expiresAt: string | null | undefined): { expired: boolean; label: string } {
  if (!expiresAt) return { expired: false, label: '' }
  const diff = new Date(expiresAt).getTime() - Date.now()
  if (diff <= 0) return { expired: true, label: 'File expired' }
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  if (h > 0) return { expired: false, label: `Expires in ${h}h ${m}m` }
  return { expired: false, label: `Expires in ${m}m` }
}

type StatusFilter = 'all' | 'completed' | 'processing' | 'failed'

// Neon Realtime WebSocket URL. When unset, history falls back to a one-off fetch.
const REALTIME_URL = import.meta.env.VITE_NEON_REALTIME_URL

function toRecord(row: LiveConversionRow): ConversionRecord {
  return {
    id: row.id,
    user_id: row.user_id ?? undefined,
    file_name: row.file_name,
    status: row.status,
    r2_key: row.r2_key,
    output_url: row.output_url,
    file_size: row.file_size == null ? null : Number(row.file_size),
    expires_at: row.expires_at ? new Date(row.expires_at).toISOString() : null,
    created_at: row.created_at ? new Date(row.created_at).toISOString() : '',
  }
}

// Keeps the history in step with the live query. Renders nothing.
function LiveConversionsSync({
  sealedQuery,
  onRows,
  onFailed,
}: {
  sealedQuery: SealedLiveQuery<LiveConversionRow>
  onRows: (rows: ConversionRecord[]) => void
  onFailed: (reason: string) => void
}) {
  const renewFailures = useRef(0)
  // Sealed queries expire after about a minute; the hook renews them through this.
  // After repeated failures (e.g. the session ended) stop and fall back to a fetch.
  const refreshQuery = useCallback(async () => {
    try {
      const query = await conversionService.getLiveConversionsQuery()
      renewFailures.current = 0
      return query
    } catch (err) {
      renewFailures.current += 1
      if (renewFailures.current >= 3) onFailed('renewal failed')
      throw err
    }
  }, [onFailed])

  const { data, status, error } = useLiveQuery(sealedQuery, { refreshQuery })

  useEffect(() => {
    if (data) onRows(data.map(toRecord))
  }, [data, onRows])

  useEffect(() => {
    if (status === 'error') onFailed(error?.message ?? 'subscription error')
  }, [status, error, onFailed])

  return null
}

const filterOptions: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'completed', label: 'Done' },
  { key: 'processing', label: 'Processing' },
  { key: 'failed', label: 'Failed' },
]

const ConversionHistory = () => {
  const { user } = useAuth()
  const [conversions, setConversions] = useState<ConversionRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [realtimeClient, setRealtimeClient] = useState<RealtimeClient | null>(null)
  const [sealedQuery, setSealedQuery] = useState<SealedLiveQuery<LiveConversionRow> | null>(null)
  const [liveFailed, setLiveFailed] = useState(false)
  const isLive = Boolean(REALTIME_URL && realtimeClient && sealedQuery && !liveFailed)

  const loadConversions = useCallback(async () => {
    if (!user) { setLoading(false); return }
    try {
      const data = await conversionService.getUserConversions(user.id)
      setConversions(data || [])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load')
      setConversions([])
    } finally {
      setLoading(false)
    }
  }, [user])

  // Live mode: one Realtime connection while the dashboard is open.
  useEffect(() => {
    if (!REALTIME_URL || !user || liveFailed) return
    const client = createRealtimeClient({ url: REALTIME_URL })
    setRealtimeClient(client)
    return () => {
      client.close()
      setRealtimeClient(null)
    }
  }, [user?.id, liveFailed])

  useEffect(() => {
    if (!user) { setLoading(false); return }
    if (!REALTIME_URL || liveFailed) { loadConversions(); return }
    let cancelled = false
    conversionService.getLiveConversionsQuery()
      .then((query) => { if (!cancelled) setSealedQuery(query) })
      .catch((err) => {
        console.warn('[history] live updates unavailable, using a one-off fetch:', err)
        if (!cancelled) setLiveFailed(true)
      })
    return () => { cancelled = true }
  }, [user?.id, liveFailed, loadConversions])

  const handleLiveRows = useCallback((rows: ConversionRecord[]) => {
    setConversions(rows)
    setError(null)
    setLoading(false)
  }, [])

  const handleLiveFailed = useCallback((reason: string) => {
    console.warn('[history] live updates stopped:', reason)
    setSealedQuery(null)
    setLiveFailed(true)
  }, [])

  // The live connection must deliver the list promptly; if it doesn't (the
  // connection hangs), fall back to a normal fetch so the spinner always ends.
  useEffect(() => {
    if (!loading || !user || !REALTIME_URL || liveFailed) return
    const timer = window.setTimeout(() => handleLiveFailed('no data within 8 seconds'), 8000)
    return () => window.clearTimeout(timer)
  }, [loading, user?.id, liveFailed, handleLiveFailed])

  const handleRetry = () => {
    setError(null)
    setLoading(true)
    loadConversions()
  }

  const liveSync = isLive && realtimeClient && sealedQuery ? (
    <RealtimeProvider client={realtimeClient}>
      <LiveConversionsSync sealedQuery={sealedQuery} onRows={handleLiveRows} onFailed={handleLiveFailed} />
    </RealtimeProvider>
  ) : null
  const withSync = (node: ReactNode) => <>{liveSync}{node}</>

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadConversions()
    setRefreshing(false)
  }

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = { all: conversions.length, completed: 0, processing: 0, failed: 0 }
    for (const conv of conversions) {
      if (conv.status === 'completed') counts.completed++
      else if (conv.status === 'failed') counts.failed++
      else counts.processing++
    }
    return counts
  }, [conversions])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    return conversions.filter((conv) => {
      if (statusFilter === 'completed' && conv.status !== 'completed') return false
      if (statusFilter === 'failed' && conv.status !== 'failed') return false
      if (statusFilter === 'processing' && (conv.status === 'completed' || conv.status === 'failed')) return false
      if (query && !conv.file_name.toLowerCase().includes(query)) return false
      return true
    })
  }, [conversions, search, statusFilter])

  const hasActiveFilters = search.trim() !== '' || statusFilter !== 'all'

  const handleDownload = async (conv: ConversionRecord) => {
    if (!conv.r2_key && !conv.output_url) return
    setDownloadingId(conv.id)
    try {
      const { url } = conv.r2_key
        ? await r2Service.getDownloadUrl(conv.r2_key)
        : { url: conv.output_url! }
      const a = document.createElement('a')
      a.href = url
      a.download = getHistoryDownloadName(conv)
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch {
      toast.error('Could not generate download link. The file may have been removed.')
    } finally {
      setDownloadingId(null)
    }
  }

  const getHistoryDownloadName = (conv: ConversionRecord) => {
    if (conv.r2_key?.toLowerCase().endsWith('.zip')) {
      return conv.file_name.replace(/\.(xlsx|xls)$/i, '_split.zip')
    }

    if (conv.file_name.toLowerCase().endsWith('.pdf')) {
      return withExcelAdvertisingSuffix(conv.file_name.replace(/\.pdf$/i, '.xlsx'))
    }

    return conv.file_name
  }

  const statusLabel = (status: string) =>
    status === 'completed' ? 'Done' : status === 'failed' ? 'Failed' : 'Processing'

  const renderStatus = (status: string) => {
    const key = status === 'completed' || status === 'failed' ? status : 'processing'
    return <StatusBadge tone={key === 'completed' ? 'success' : key === 'failed' ? 'danger' : 'pending'}>{statusLabel(status)}</StatusBadge>
  }

  // The download button, or why there is none, plus how long the file stays.
  const renderDownload = (conv: ConversionRecord) => {
    const { expired, label } = expiryInfo(conv.expires_at)
    if (conv.status === 'failed') return <span className="dash-muted">Nothing to download</span>
    if (conv.status !== 'completed') return <span className="dash-muted">Not ready</span>
    const stored = Boolean(conv.r2_key || conv.output_url)
    if (!stored) return <span className="dash-muted">No file stored</span>
    if (expired) return <span className="dash-muted">Deleted after 24 hours</span>
    const busy = downloadingId === conv.id
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleDownload(conv)}
          disabled={busy}
          aria-busy={busy}
          aria-label={`Download ${getHistoryDownloadName(conv)}`}
        >
          {busy ? <Spinner aria-hidden="true" /> : <Download aria-hidden="true" />}
          {busy ? 'Preparing' : 'Download'}
        </Button>
        {label && <span className="dash-cell-note">{label.replace('Expires in', 'Deleted in')}</span>}
      </>
    )
  }

  if (loading) {
    return withSync(
      <div className="dash-table-wrap grid gap-3 p-4" aria-busy="true" aria-label="Loading your conversions">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-9 w-28" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return withSync(
      <Empty className="dash-table-wrap" role="alert">
        <EmptyHeader>
          <EmptyTitle>The history did not load</EmptyTitle>
          <EmptyDescription>{error}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" size="sm" onClick={handleRetry}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  if (conversions.length === 0) {
    return withSync(
      <Empty className="dash-table-wrap">
        <EmptyHeader>
          <EmptyTitle>No conversions yet</EmptyTitle>
          <EmptyDescription>Files you convert above are listed here. Each download stays available for 24 hours.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return withSync(
    <div>
      <div className="dash-toolbar">
        <InputGroup className="w-full sm:max-w-xs">
          <InputGroupAddon>
            <Search className="size-4 text-gray-500" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by file name"
            aria-label="Search conversions by file name"
          />
          {search && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-sm" onClick={() => setSearch('')} aria-label="Clear search">
                <X aria-hidden="true" />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>

        <div className="dash-filters" role="group" aria-label="Filter by status">
          {filterOptions.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setStatusFilter(option.key)}
              className="dash-filter"
              aria-pressed={statusFilter === option.key}
            >
              {option.label} <span>{statusCounts[option.key]}</span>
            </button>
          ))}
          {isLive ? (
            <span className="dash-live" title="This list updates by itself">Live</span>
          ) : (
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing} aria-label="Refresh history">
              <RefreshCw className={refreshing ? 'animate-spin' : undefined} aria-hidden="true" />
              Refresh
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty className="dash-table-wrap">
          <EmptyHeader>
            <EmptyTitle>Nothing matches</EmptyTitle>
            <EmptyDescription>No conversion has that name or status.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={() => { setSearch(''); setStatusFilter('all') }}>
              Clear the search and filter
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          {/* Narrow screens: one ruled row per file */}
          <ul className="dash-list md:hidden">
            {filtered.map((conv) => (
              <li key={conv.id}>
                <div className="dash-list-row">
                  <span className="dash-file">{truncateFilename(conv.file_name, 34)}</span>
                  {renderStatus(conv.status)}
                </div>
                <span className="dash-file-meta">
                  {formatDate(conv.created_at)}{conv.file_size ? ` · ${formatFileSize(conv.file_size)}` : ''}
                </span>
                <div>{renderDownload(conv)}</div>
              </li>
            ))}
          </ul>

          {/* Wider screens: a table with a sticky header */}
          <div className="dash-table-wrap hidden md:block">
            <table className="dash-table">
              <caption className="sr-only">Your conversions, newest first</caption>
              <thead>
                <tr>
                  <th scope="col">File</th>
                  <th scope="col">Converted</th>
                  <th scope="col">Status</th>
                  <th scope="col">Download</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((conv) => (
                  <tr key={conv.id}>
                    <td>
                      <span className="dash-file" title={conv.file_name}>{truncateFilename(conv.file_name, 48)}</span>
                      <span className="dash-file-meta">{conv.file_size ? formatFileSize(conv.file_size) : 'Size unknown'}</span>
                    </td>
                    <td className="num">{formatDate(conv.created_at)}</td>
                    <td>{renderStatus(conv.status)}</td>
                    <td>{renderDownload(conv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="dash-usage-foot">
        <p>Converted files are deleted from our servers after 24 hours. This list keeps the record.</p>
        <p className="tabular-nums">Showing {filtered.length} of {conversions.length}</p>
      </div>
    </div>
  )
}

export default ConversionHistory
