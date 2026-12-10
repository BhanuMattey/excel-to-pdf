// Blog responses captured at build time. The prerender step renders pages with
// them and writes them into the page as window.__BLOG_SEED__, so the first
// client render shows the same article instead of a loading state.
type Seed = Record<string, unknown>

declare global {
  interface Window { __BLOG_SEED__?: Seed }
}

let seed: Seed = typeof window !== 'undefined' && window.__BLOG_SEED__ ? window.__BLOG_SEED__ : {}

/** Build time only: the responses the next render may use, keyed by useBlog query. */
export function setBlogSeed(next: Seed) {
  seed = next
}

export function peekBlogSeed<T>(query: string): T | undefined {
  return seed[query] as T | undefined
}

/** Reads a seeded response once; later visits to the same query fetch fresh data. */
export function takeBlogSeed(query: string): boolean {
  if (!(query in seed)) return false
  delete seed[query]
  return true
}
