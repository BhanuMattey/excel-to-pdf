// Runs after `vite build` and `vite build --ssr src/entry-server.tsx`.
// Writes a full HTML page for every public route into dist/ (served by Vercel
// before the SPA rewrite, see cleanUrls in vercel.json), dist/sitemap.xml and dist/llms.txt.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssrEntry = join(root, 'dist-ssr', 'entry-server.js')
const SITE_URL = 'https://excelfrompdf.com'
const today = new Date().toISOString().slice(0, 10)

// Public, indexable pages. lastmod: change the date when the page's content changes.
const STATIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly', lastmod: '2026-12-10' },
  { path: '/excel-to-pdf', priority: '0.9', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/pdf-to-word', priority: '0.9', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/word-to-pdf', priority: '0.9', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/split-excel', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/auto-correct', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/auto-deskew', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/invoice-to-excel', priority: '0.9', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/image-to-excel', priority: '0.9', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/pdf-to-csv', priority: '0.9', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/merge-pdf', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/split-pdf', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/jpg-to-pdf', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/csv-to-excel', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/merge-excel', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/tools', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-11' },
  { path: '/pricing', priority: '0.8', changefreq: 'monthly', lastmod: '2026-12-10' },
  { path: '/blog', priority: '0.7', changefreq: 'daily', lastmod: today },
  { path: '/contact', priority: '0.4', changefreq: 'yearly', lastmod: '2026-06-14' },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly', lastmod: '2026-06-14' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly', lastmod: '2026-06-14' },
  { path: '/delete-account', priority: '0.2', changefreq: 'yearly', lastmod: '2026-12-09' },
]

const { render, handleBlogRequest, bankStatementPaths, toolItems, toolGroups, PRICES, facts, ANSWERS } = await import(pathToFileURL(ssrEntry).href)
// Bank statement pages (src/content/bankPaths.ts). Bump lastmod when their copy changes.
STATIC_ROUTES.splice(1, 0, ...bankStatementPaths.map((path, i) => (
  { path, priority: i === 0 ? '0.9' : '0.8', changefreq: 'monthly', lastmod: '2026-12-10' }
)))
const template = readFileSync(join(dist, 'index.html'), 'utf8')
const shellPattern = /<!-- app-shell:start -->[\s\S]*?<!-- app-shell:end -->/
if (!shellPattern.test(template)) throw new Error('index.html is missing the app-shell markers')

// Drop the homepage's own head tags; each page brings its own through Helmet.
const baseHead = template
  .replace(/\s*<title>[\s\S]*?<\/title>/, '')
  .replace(/\s*<(meta|link|script)\b[^>]*\bdata-rh="true"[^>]*?(\/>|>(?:[\s\S]*?<\/script>)?)/g, '')

const escapeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

function page(route, html, head, seed) {
  const seedScript = Object.keys(seed).length ? `<script>window.__BLOG_SEED__=${escapeJson(seed)}</script>\n    ` : ''
  return baseHead
    .replace('</head>', `    ${head}\n  </head>`)
    .replace(shellPattern, () => `<!-- app-shell:start -->\n    ${seedScript}<div id="root" data-route="${route}">${html}</div>\n    <!-- app-shell:end -->`)
}

function outFile(route) {
  return route === '/' ? join(dist, 'index.html') : join(dist, `${route.slice(1)}.html`)
}

async function write(route, seed = {}, file = outFile(route)) {
  const { html, head } = await render(route, seed)
  const notFound = route === '/404'
  if (!notFound && !head.includes('rel="canonical"')) throw new Error(`${route} rendered without a canonical link`)
  if (notFound && !head.includes('noindex')) throw new Error('the 404 page rendered without noindex')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, page(route, html, head, seed))
}

// Blog: every published post, fetched from Sanity. A Sanity outage must not
// fail the deploy, so blog pages then fall back to client rendering.
async function blogData() {
  const seeds = { '/blog': {} }
  const posts = []
  try {
    for (let pageNo = 1; pageNo <= 100; pageNo++) {
      const res = await handleBlogRequest('GET', `/api/blog?page=${pageNo}`)
      if (res.status !== 200) throw new Error(`listing page ${pageNo}: ${res.status}`)
      if (pageNo === 1) seeds['/blog'] = { 'page=1': res.body }
      posts.push(...res.body.posts)
      if (!res.body.hasNextPage) break
    }
    for (const summary of posts) {
      const query = new URLSearchParams({ slug: summary.slug }).toString()
      const res = await handleBlogRequest('GET', `/api/blog?${query}`)
      if (res.status === 200) seeds[`/blog/${summary.slug}`] = { [query]: res.body }
    }
  } catch (error) {
    console.warn(`[prerender] Blog skipped, it will render in the browser: ${error.message}`)
    return { seeds: {}, posts: [] }
  }
  return { seeds, posts: posts.filter((p) => seeds[`/blog/${p.slug}`]) }
}

const blog = await blogData()
for (const { path } of STATIC_ROUTES) {
  if (path === '/blog' && !blog.seeds['/blog']) continue
  await write(path, blog.seeds[path] ?? {})
}
for (const post of blog.posts) await write(`/blog/${post.slug}`, blog.seeds[`/blog/${post.slug}`])
// Vercel serves dist/404.html, with a 404 status, for any address that matches no file or rewrite.
await write('/404', {}, join(dist, '404.html'))
// An empty page for the signed-in and sign-in pages (vercel.json rewrites them here) and for
// blog posts published since this build (api/public fills in the post's title). It must not
// carry the home page's title, canonical or "index", or Google gets mixed signals.
// src/server/public-api.ts replaces these exact two tags; keep them in step.
writeFileSync(join(dist, 'app-shell.html'), page('/app-shell', '', '<title>ExcelFromPDF</title>\n    <meta name="robots" content="noindex, nofollow" />', {}))

const urls = [
  ...STATIC_ROUTES.map((r) => ({ loc: `${SITE_URL}${r.path === '/' ? '/' : r.path}`, ...r })),
  ...blog.posts.map((p) => ({
    loc: `${SITE_URL}/blog/${p.slug}`, lastmod: (p.updatedAt || p.publishedAt || today).slice(0, 10), changefreq: 'monthly', priority: '0.6',
  })),
]
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`)

// llms.txt (llmstxt.org): a plain summary for AI assistants and agents, built from
// the tool list, prices, shared facts and home FAQ the pages themselves use.
const inr = (n) => `₹${n.toLocaleString('en-IN')}`
const bankName = (path) => ({ hdfc: 'HDFC Bank', sbi: 'SBI', icici: 'ICICI Bank', axis: 'Axis Bank', kotak: 'Kotak Mahindra Bank' })[path.slice(1).split('-')[0]]
const where = (t) => t.tier === 'free' ? 'free, runs in the browser' : 'free to try, unlimited on Pro'
writeFileSync(join(dist, 'llms.txt'), `# ExcelFromPDF

> ExcelFromPDF (${SITE_URL}) converts PDF tables, such as bank statements, invoices and scanned reports, into editable Excel (.xlsx) workbooks. Amounts, currency and percentages come out as numeric cells, so SUM, sorting and filters work straight away. Scanned PDFs and photos of tables go through OCR. It also has free PDF and Excel tools that run in the browser.

Key facts:

- ${facts.TRY_FREE}
- File limits: ${facts.FREE_PDF}
- Pro: ${inr(PRICES.INR.monthly)} a month or ${inr(PRICES.INR.yearly)} a year; in US dollars, $${PRICES.USD.monthly} a month or $${PRICES.USD.yearly} a year. Unlimited conversions, larger files, more accurate OCR and conversion history. Paid through Razorpay (UPI, cards, netbanking, wallets; international cards in US dollars).
- Free for good: ${toolItems.filter((t) => t.tier === 'free').map((t) => t.title).join(', ')}. They run in the browser on your own device, so there is no account, no limit and no watermark, and the files are never sent to our servers.
- Privacy: ${facts.KEPT} Files travel over HTTPS.
- Billing: Pro bought on the website is changed or cancelled from the dashboard; Pro bought in the ExcelFromPDF Android app through Google Play is changed or cancelled in the Play Store. One plan covers both.
- PDF to Excel output: one sheet per PDF page, or all pages stacked on one sheet (chosen before upload).
- Works in any modern browser on Windows, Mac, Linux, Android and iPhone; nothing to install.

${toolGroups.map((group) => `## ${group}

${toolItems.filter((t) => t.group === group).map((t) => `- [${t.title}](${SITE_URL}${t.path}): ${t.description} (${t.formats}; ${where(t)})`).join('\n')}`).join('\n\n')}

## Bank statements to Excel

${bankStatementPaths.map((path) => `- [${bankName(path) ? `${bankName(path)} statement to Excel` : 'Bank statement to Excel, any bank'}](${SITE_URL}${path})`).join('\n')}

## Common questions

${ANSWERS.map(([q, a]) => `- ${q} ${a}`).join('\n')}

## More

- [All tools](${SITE_URL}/tools): every tool, free and Pro
- [Pricing](${SITE_URL}/pricing): Free and Pro compared, with billing questions
- [Blog](${SITE_URL}/blog): guides to PDF and spreadsheet work
- [Privacy policy](${SITE_URL}/privacy)
- [Contact](${SITE_URL}/contact): a person replies within 12 hours
`)

rmSync(join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`[prerender] ${STATIC_ROUTES.length} pages, ${blog.posts.length} blog posts, sitemap with ${urls.length} URLs, llms.txt.`)
