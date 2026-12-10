import { useEffect, useState } from 'react'
import { peekBlogSeed, takeBlogSeed } from '../lib/blogSeed'

export interface BlogFailure { status: number; message: string; code?: string }
type BlogState<T> = { key: string; data: T | null; error: BlogFailure | null; loading: boolean }

/** Requests are cancelled on route/filter changes, so older results never replace new ones. */
export function useBlog<T>(query: string) {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<BlogState<T>>(() => {
    const seeded = peekBlogSeed<T>(query)
    return seeded
      ? { key: query, data: seeded, error: null, loading: false }
      : { key: query, data: null, error: null, loading: true }
  })
  useEffect(() => {
    const controller = new AbortController()
    // A prerendered page already shows the build-time copy: refresh it quietly
    // and keep it on screen if the refresh fails.
    const seeded = takeBlogSeed(query)
    if (!seeded) setState({ key: query, data: null, error: null, loading: true })
    async function load() {
      const timeout = setTimeout(() => controller.abort(), 15_000)
      try {
        const response = await fetch(`/api/blog${query ? `?${query}` : ''}`, { signal: controller.signal })
        const body = await response.json()
        if (!response.ok) throw { status: response.status, message: body.error || 'We could not load the journal.', code: body.code }
        if (!controller.signal.aborted) setState({ key: query, data: body, error: null, loading: false })
      } catch (error) {
        if (!active || seeded) return
        const failure = error as Partial<BlogFailure>
        setState({ key: query, data: null, error: { status: failure.status || 0, code: failure.code, message: failure.message || 'We could not load the journal. Please try again.' }, loading: false })
      } finally { clearTimeout(timeout) }
    }
    let active = true
    void load()
    return () => { active = false; controller.abort() }
  }, [query, attempt])
  const current = state.key === query ? state : { data: null, error: null, loading: true }
  return { ...current, retry: () => setAttempt((value) => value + 1) }
}
