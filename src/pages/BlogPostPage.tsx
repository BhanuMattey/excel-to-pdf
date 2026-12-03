import { Link, useParams } from 'react-router-dom'
import BlogLayout, { BlogLoading, BlogStatus } from '../components/blog/BlogLayout'
import SEO from '../components/SEO'
import RichText, { safeContentUrl } from '../components/blog/RichText'
import { useBlog } from '../hooks/useBlog'
import type { BlogPost } from '../types/blog'
import { postDate } from '../lib/blog'

function Article() {
  const { slug = '' } = useParams<{ slug: string }>()
  const { data, loading, error, retry } = useBlog<{ post: BlogPost }>(new URLSearchParams({ slug }).toString())
  if (loading || error || !data) return <>
    <SEO title={error?.status === 404 ? 'Article not found' : 'The journal'} description="PDF and spreadsheet guides from ExcelFromPDF." noindex />
    {loading ? <BlogLoading /> : error ? <BlogStatus error={error} retry={retry} heading="h1" /> : null}
  </>

  const { post } = data
  const cover = safeContentUrl(post.coverImage?.url, true)
  const avatar = safeContentUrl(post.author?.picture?.url, true)
  const readingTime = post.readingTime || Math.max(1, Math.ceil(post.bodyText.trim().split(/\s+/).length / 220))
  return (
    <article className="blog-article">
      <SEO title={post.seoTitle || post.title} description={post.seoDescription || post.excerpt} canonical={`/blog/${post.slug}`} ogType="article" ogImage={cover} schema={{
        '@type': 'BlogPosting', headline: post.title, description: post.excerpt,
        datePublished: post.publishedAt, dateModified: post.updatedAt,
        mainEntityOfPage: `https://excelfrompdf.com/blog/${post.slug}`,
        ...(cover ? { image: [cover] } : {}),
        author: { '@type': post.author ? 'Person' : 'Organization', name: post.author?.name || 'ExcelFromPDF' },
        publisher: { '@type': 'Organization', name: 'ExcelFromPDF', url: 'https://excelfrompdf.com' },
      }} />
      <nav className="blog-breadcrumb" aria-label="Breadcrumb"><Link to="/">Home</Link><span aria-hidden="true">/</span><Link to="/blog">Journal</Link><span aria-hidden="true">/</span><span aria-current="page">Article</span></nav>
      <header className="blog-article-header">
        <div className="blog-tags">{post.categories.map((category) => <Link key={category.id} to={`/blog?category=${encodeURIComponent(category.slug)}`}>{category.name}</Link>)}</div>
        <h1>{post.title}</h1>
        <p className="blog-standfirst">{post.excerpt}</p>
        <div className="blog-byline">
          {avatar && <img src={avatar} alt="" width={44} height={44} />}
          <span>{post.author?.name || 'ExcelFromPDF'}</span><time dateTime={post.publishedAt}>{postDate(post.publishedAt)}</time><span>{readingTime} min read</span>
        </div>
      </header>
      {cover && <figure className="blog-article-cover"><img src={cover} alt={post.coverImageAlt || ''} width={post.coverImage?.width || undefined} height={post.coverImage?.height || undefined} decoding="async" /></figure>}
      <div className="blog-article-body"><RichText value={post.body} />
        {post.author && <aside className="blog-author"><p className="blog-eyebrow">Written by</p><h2>{post.author.name}</h2>{post.author.bio && <p>{post.author.bio}</p>}</aside>}
        <div className="blog-article-end"><Link className="text-link" to="/blog">Back to the journal</Link><Link className="btn btn-accent" to="/">Try PDF to Excel</Link></div>
      </div>
    </article>
  )
}

export default function BlogPostPage() {
  return <BlogLayout><Article /></BlogLayout>
}
