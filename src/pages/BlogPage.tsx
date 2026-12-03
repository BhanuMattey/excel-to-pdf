import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Search } from 'lucide-react'
import BlogLayout, { BlogLoading, BlogStatus } from '../components/blog/BlogLayout'
import SEO from '../components/SEO'
import { safeContentUrl } from '../components/blog/RichText'
import { useBlog } from '../hooks/useBlog'
import type { BlogListing, BlogPostSummary } from '../types/blog'
import { postDate } from '../lib/blog'

function PostCard({ post, lead }: { post: BlogPostSummary; lead: boolean }) {
  const cover = safeContentUrl(post.coverImage?.url, true)
  return (
    <article className={`blog-card${lead ? ' blog-card-lead' : ''}`}>
      <Link to={`/blog/${post.slug}`} className="blog-card-link">
        <div className={`blog-card-image${!cover ? ' blog-card-placeholder' : ''}`}>
          {cover ? <img src={cover} alt={post.coverImageAlt || ''} width={post.coverImage?.width || undefined} height={post.coverImage?.height || undefined} loading={lead ? 'eager' : 'lazy'} decoding="async" /> : <BookOpen size={56} strokeWidth={1} aria-hidden="true" />}
        </div>
        <div className="blog-card-copy">
          <div className="blog-meta"><span>{post.categories[0]?.name || 'The journal'}</span><time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time></div>
          <h2>{post.title}</h2>
          <p>{post.excerpt}</p>
          <div className="blog-card-foot"><span>{post.author?.name || 'ExcelFromPDF'}</span><span>{post.readingTime ? `${post.readingTime} min read` : 'Read article'}</span></div>
        </div>
      </Link>
    </article>
  )
}

function BlogContent() {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') || ''
  const category = params.get('category') || ''
  const rawPage = Number(params.get('page') || 1)
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 && rawPage <= 100 ? rawPage : 1
  const query = new URLSearchParams({ page: String(page), ...(search ? { q: search } : {}), ...(category ? { category } : {}) }).toString()
  const { data, error, loading, retry } = useBlog<BlogListing>(query)
  function update(values: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next)
  }
  function onSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    update({ q: String(new FormData(event.currentTarget).get('q') || '').trim(), page: '' })
  }
  function pageHref(value: number) {
    const next = new URLSearchParams(params)
    if (value === 1) next.delete('page')
    else next.set('page', String(value))
    return `/blog${next.size ? `?${next}` : ''}`
  }
  return (
    <>
      <SEO title="The journal | PDF & Excel guides" description="Practical guides for cleaner spreadsheets, better PDFs, and less time spent on the repetitive work." canonical="/blog" noindex={!!search || !!category || page > 1} schema={{ '@type': 'Blog', name: 'ExcelFromPDF journal', url: 'https://excelfrompdf.com/blog' }} />
      <header className="blog-intro">
        <p className="blog-eyebrow">The ExcelFromPDF journal</p>
        <h1>Less busywork.<br /><span>More know-how.</span></h1>
        <p className="blog-intro-text">Practical reads for better PDFs, cleaner spreadsheets, and a little more time back in your day.</p>
      </header>
      <section className="blog-library" aria-label="Journal articles">
        <div className="blog-toolbar">
          <div className="blog-filter">
            <label htmlFor="blog-category">Explore by topic</label>
            <select id="blog-category" value={category} onChange={(event) => update({ category: event.target.value, page: '' })}>
              <option value="">All topics</option>
              {category && !data?.categories.some((item) => item.slug === category) && <option value={category}>{category}</option>}
              {data?.categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
            </select>
          </div>
          <form className="blog-search" onSubmit={onSearch} role="search">
            <label htmlFor="blog-search" className="sr-only-text">Search article titles and summaries</label>
            <Search size={19} aria-hidden="true" />
            <input key={search} id="blog-search" name="q" type="search" defaultValue={search} maxLength={120} placeholder="Find a useful read" />
            <button type="submit">Search</button>
          </form>
        </div>
        {(search || category) && <div className="blog-results"><p>{search ? `Results for “${search}”` : 'Filtered by topic'}{data ? ` · ${data.total} article${data.total === 1 ? '' : 's'}` : ''}</p><Link to="/blog" className="text-link">Clear filters</Link></div>}
        <div aria-busy={loading}>
          {loading ? <BlogLoading /> : error ? <BlogStatus error={error} retry={retry} /> : data?.posts.length ? (
            <>
              <div className="blog-grid">{data.posts.map((post, index) => <PostCard key={post.id} post={post} lead={page === 1 && index === 0 && !search && !category} />)}</div>
              {(page > 1 || data.hasNextPage) && <nav className="blog-pagination" aria-label="Article pages">
                {page > 1 ? <Link className="btn btn-tone" to={pageHref(page - 1)}>Previous</Link> : <span />}
                <span>Page {page} of {Math.min(100, Math.max(page, Math.ceil(data.total / data.pageSize)))}</span>
                {data.hasNextPage ? <Link className="btn btn-accent" to={pageHref(page + 1)}>Next page</Link> : <span />}
              </nav>}
            </>
          ) : <section className="blog-status" role="status"><BookOpen size={36} aria-hidden="true" /><h2 className="t-head">{search || category || page > 1 ? 'No articles here yet.' : 'The first chapter is coming.'}</h2><p>{search || category ? 'Try a different topic or search term.' : 'We’re putting together useful guides. Check back soon.'}</p>{(search || category || page > 1) && <Link to="/blog" className="text-link">Browse all articles</Link>}</section>}
        </div>
      </section>
      <aside className="blog-cta"><div><p className="blog-eyebrow">Put it into practice</p><h2 className="t-head">Your next spreadsheet<br />starts here.</h2></div><Link to="/" className="btn btn-lime">Try PDF to Excel</Link></aside>
    </>
  )
}

export default function BlogPage() {
  return <BlogLayout><BlogContent /></BlogLayout>
}
