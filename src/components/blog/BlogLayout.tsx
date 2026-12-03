import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'
import PublicNavbar from '../layout/PublicNavbar'
import Footer from '../layout/Footer'
import type { BlogFailure } from '../../hooks/useBlog'
import '../../styles/blog.css'

export default function BlogLayout({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname, search])
  return (
    <div className="blog-page">
      <a href="#blog-main" className="blog-skip">Skip to content</a>
      <PublicNavbar />
      <main id="blog-main" className="blog-main">{children}</main>
      <Footer />
    </div>
  )
}

export function BlogStatus({ error, retry, heading: Heading = 'h2' }: { error: BlogFailure; retry: () => void; heading?: 'h1' | 'h2' }) {
  const missing = error.status === 404
  return (
    <section className="blog-status" role="status">
      <Heading className="t-head">{missing ? 'Article not found' : error.status === 503 ? 'Good reads are on the way.' : 'A little pause in the reading.'}</Heading>
      <p>{error.message}</p>
      <div className="blog-actions">
        {!missing && <button type="button" className="btn btn-accent" onClick={retry}>Try again</button>}
        <Link to={missing ? '/blog' : '/'} className="text-link">{missing ? 'Browse all articles' : 'Back to the tools'}</Link>
      </div>
    </section>
  )
}

export function BlogLoading() {
  return <div className="blog-loading" role="status" aria-live="polite"><span className="blog-loading-bar" /><p>Opening the journal…</p></div>
}
