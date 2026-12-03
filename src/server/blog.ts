import { createClient } from '@sanity/client'
import { BLOG_POST_QUERY, BLOG_POSTS_QUERY, BLOG_TOPICS_QUERY } from '../sanity/queries.js'
import { SANITY_API_VERSION, SANITY_DATASET, SANITY_PROJECT_ID } from '../sanity/config.js'
import { sanityImageUrl } from '../sanity/image.js'
import type { BLOG_POST_QUERY_RESULT, BLOG_POSTS_QUERY_RESULT, BLOG_TOPICS_QUERY_RESULT } from '../sanity.types.js'
import type { BlogAsset, BlogCategory, BlogPost, BlogPostSummary } from '../types/blog.js'

const PAGE_SIZE = 9
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

type ListingParams = { category: string; categoryIds: string[]; search: string; start: number; end: number }
export interface BlogSource {
  topics(category: string): Promise<BLOG_TOPICS_QUERY_RESULT>
  posts(params: ListingParams): Promise<BLOG_POSTS_QUERY_RESULT>
  post(slug: string): Promise<BLOG_POST_QUERY_RESULT>
}

/** This module is only imported by server handlers. Never expose a token via VITE_ variables. */
export function createBlogClient() {
  return createClient({
    projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET, apiVersion: SANITY_API_VERSION,
    useCdn: true, perspective: 'published', token: process.env.SANITY_READ_TOKEN?.trim() || undefined,
    timeout: 10_000, maxRetries: 1,
  })
}

export function createBlogSource(): BlogSource {
  const client = createBlogClient()
  return {
    topics: (category) => client.fetch(BLOG_TOPICS_QUERY, { category }),
    posts: (params) => client.fetch(BLOG_POSTS_QUERY, params),
    post: (slug) => client.fetch(BLOG_POST_QUERY, { slug }),
  }
}

class BlogError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message) }
}

type RawSummary = BLOG_POSTS_QUERY_RESULT['posts'][number]
type RawImage = Pick<NonNullable<RawSummary['coverImage']>, 'asset' | 'crop' | 'hotspot'> | null
function imageAsset(image: RawImage, width: number): BlogAsset | null {
  if (!image?.asset?._id) return null
  const dimensions = image.asset.metadata?.dimensions
  return {
    url: sanityImageUrl({ _type: 'image', asset: { _ref: image.asset._id }, crop: image.crop, hotspot: image.hotspot }, width),
    width: dimensions?.width, height: dimensions?.height,
  }
}
function categoryValue(category: { id: string; name: string | null; slug: string | null } | null): category is BlogCategory {
  return !!category?.id && !!category.name && !!category.slug
}
function summary(post: RawSummary): BlogPostSummary {
  return {
    id: post.id, title: post.title || 'Untitled article', slug: post.slug || '', excerpt: post.excerpt || '',
    publishedAt: post.publishedAt || post.updatedAt, updatedAt: post.updatedAt,
    readingTime: post.readingTime, coverImageAlt: post.coverImageAlt,
    coverImage: imageAsset(post.coverImage, 1600),
    author: post.author ? { name: post.author.name || 'ExcelFromPDF', picture: imageAsset(post.author.picture, 96) } : null,
    categories: (post.categories || []).filter(categoryValue),
  }
}

export interface BlogResponse { status: number; headers: Record<string, string>; body: unknown }

/** Shared by Vercel and Vite. Only fixed, published-perspective queries are exposed. */
export async function handleBlogRequest(method: string | undefined, requestUrl: string, source?: BlogSource): Promise<BlogResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  if (method !== 'GET') return { status: 405, headers: { ...headers, Allow: 'GET' }, body: { error: 'Method not allowed' } }
  try {
    const params = new URL(requestUrl, 'http://localhost').searchParams
    const slug = params.get('slug')
    if (slug !== null) {
      if (!SLUG.test(slug) || slug.length > 160) throw new BlogError(400, 'INVALID_SLUG', 'Invalid article address.')
      const raw = await (source || createBlogSource()).post(slug)
      if (!raw) throw new BlogError(404, 'POST_NOT_FOUND', 'This article is no longer available.')
      const post: BlogPost = {
        ...summary(raw), body: raw.body || [], bodyText: raw.bodyText || '',
        seoTitle: raw.seoTitle, seoDescription: raw.seoDescription,
      }
      if (post.author) post.author.bio = raw.author?.bio
      headers['Cache-Control'] = 'public, max-age=0, s-maxage=60'
      return { status: 200, headers, body: { post } }
    }
    const pageValue = params.get('page') ?? '1'
    const page = Number(pageValue)
    const category = params.get('category')?.trim() || ''
    const query = params.get('q')?.trim() || ''
    if (!/^\d+$/.test(pageValue) || !Number.isSafeInteger(page) || page < 1 || page > 100 || query.length > 120 || (category && (!SLUG.test(category) || category.length > 160))) {
      throw new BlogError(400, 'INVALID_FILTER', 'Please use a valid page, category, and search term.')
    }
    const reader = source || createBlogSource()
    // GROQ match uses word-prefix search. Values stay parameters, never query text.
    const search = query ? query.split(/\s+/).map(word => `${word.replace(/\*/g, '')}*`).join(' ') : ''
    const start = (page - 1) * PAGE_SIZE
    const topicsPromise = reader.topics(category)
    const fetchPosts = (categoryIds: string[]) => reader.posts({ category, categoryIds, search, start, end: start + PAGE_SIZE })
    const postsPromise = category ? topicsPromise.then(topics => fetchPosts(topics.categoryIds)) : fetchPosts([])
    const [topics, listing] = await Promise.all([topicsPromise, postsPromise])
    headers['Cache-Control'] = 'public, max-age=0, s-maxage=60'
    return {
      status: 200, headers,
      body: {
        posts: listing.posts.map(summary), categories: topics.categories.filter(categoryValue),
        total: listing.total, page, pageSize: PAGE_SIZE, hasNextPage: page < 100 && start + listing.posts.length < listing.total,
      },
    }
  } catch (error) {
    // Keep upstream details, tokens and project internals out of visitor responses.
    const failure = error instanceof BlogError ? error : new BlogError(502, 'BLOG_UNAVAILABLE', 'We could not load the journal. Please try again in a moment.')
    return { status: failure.status, headers, body: { error: failure.message, code: failure.code } }
  }
}
