import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handleBlogRequest } from './blog.js'
import { sendContactEmails } from './contact-email.js'
import { handleRazorpayWebhook } from './razorpay.js'
import { handleRevenueCatWebhook } from './revenuecat.js'
import type { BlogPost } from '../types/blog.js'

const SITE_URL = 'https://excelfrompdf.com'
// The two tags scripts/prerender-routes.mjs writes into dist/app-shell.html.
const SHELL_TITLE = '<title>ExcelFromPDF</title>'
const SHELL_ROBOTS = '<meta name="robots" content="noindex, nofollow" />'
const FALLBACK = `<!doctype html><html lang="en"><head><meta charset="utf-8">${SHELL_TITLE}${SHELL_ROBOTS}</head><body><p>This page could not be loaded. <a href="/">Go to ExcelFromPDF</a></p></body></html>`

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// A page from this same deployment's static files, such as /404 or /app-shell.
async function staticPage(req: VercelRequest, path: string) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '')
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0]
  try {
    const response = await fetch(`${proto}://${host}${path}`)
    if (response.ok || response.status === 404) return await response.text()
  } catch (error) {
    console.error('[blog-page] static page', path, error)
  }
  return FALLBACK
}

// vercel.json sends /blog/:slug here only when the build wrote no page for that slug.
// A post published since the last deploy gets the app shell with its own title and a 200;
// an address with no post gets the real 404 page with a 404 status, not a copy of the home page.
async function blogPage(req: VercelRequest, res: VercelResponse) {
  const slug = typeof req.query.slug === 'string' ? req.query.slug : ''
  const result = await handleBlogRequest('GET', `/api/blog?${new URLSearchParams({ slug })}`)
  const missing = result.status === 400 || result.status === 404
  const html = await staticPage(req, missing ? '/404' : '/app-shell')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  if (missing) {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300')
    return res.status(404).send(html)
  }
  if (result.status !== 200) {
    // The blog source is down: crawlers come back later, the page retries in the browser.
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Retry-After', '300')
    return res.status(503).send(html)
  }
  const { post } = result.body as { post: BlogPost }
  const title = post.seoTitle || post.title
  const fullTitle = title.includes('ExcelFromPDF') ? title : `${title} - ExcelFromPDF`
  const head = [
    `<meta name="description" content="${escapeHtml(post.seoDescription || post.excerpt)}" />`,
    `<link rel="canonical" href="${SITE_URL}/blog/${post.slug}" />`,
    '<meta name="robots" content="index, follow" />',
  ].join('\n    ')
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300')
  return res.status(200).send(html.replace(SHELL_TITLE, `<title>${escapeHtml(fullTitle)}</title>`).replace(SHELL_ROBOTS, head))
}

// Public read/write endpoints share one function to fit the existing Hobby plan.
// Vercel rewrites /api/blog, /api/contact, /api/razorpay, /api/revenuecat and unbuilt /blog/:slug
// pages here with a fixed resource selector.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.query.resource === 'blog-page') return blogPage(req, res)
  if (req.query.resource === 'blog') {
    const result = await handleBlogRequest(req.method, req.url || '/api/blog')
    for (const [name, value] of Object.entries(result.headers)) res.setHeader(name, value)
    return res.status(result.status).json(result.body)
  }
  if (req.query.resource === 'revenuecat') return handleRevenueCatWebhook(req, res)
  if (req.query.resource === 'razorpay') return handleRazorpayWebhook(req, res)
  if (req.query.resource !== 'contact') return res.status(404).json({ error: 'Not found' })
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const result = await sendContactEmails(req.body)
    if (!result.ok) return res.status(result.status).json({ error: result.error })
    return res.status(200).json({ success: true })
  } catch (error) {
    console.error('[contact]', error)
    return res.status(500).json({ error: 'Failed to send message' })
  }
}
