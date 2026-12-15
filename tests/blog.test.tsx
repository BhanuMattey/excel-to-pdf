import React from 'react'
import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { renderToStaticMarkup } from 'react-dom/server'
import { createBlogClient, handleBlogRequest, type BlogSource } from '../src/server/blog'
import RichText, { safeContentUrl } from '../src/components/blog/RichText'
import publicApi from '../src/server/public-api'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { ModuleKind, ScriptTarget, transpileModule } from 'typescript'

const originalToken = process.env.SANITY_READ_TOKEN
afterEach(() => {
  if (originalToken === undefined) delete process.env.SANITY_READ_TOKEN
  else process.env.SANITY_READ_TOKEN = originalToken
})
const source = (overrides: Partial<BlogSource> = {}): BlogSource => ({
  topics: async () => ({ categories: [], categoryIds: [] }),
  posts: async () => ({ posts: [], total: 0 }),
  post: async () => null,
  ...overrides,
})
const rawPost = {
  id: 'post-1', title: 'A guide', slug: 'a-guide', excerpt: 'Useful advice',
  publishedAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-02T11:00:00Z',
  readingTime: null, coverImageAlt: null, coverImage: null, author: null, categories: [],
  body: [], bodyText: '', seoTitle: null, seoDescription: null,
}

function publicResponse() {
  const state = { status: 0, body: undefined as unknown, headers: {} as Record<string, string> }
  const response = {
    status(value: number) { state.status = value; return response },
    setHeader(key: string, value: string) { state.headers[key] = value; return response },
    json(value: unknown) { state.body = value; return response },
    send(value: unknown) { state.body = value; return response },
  }
  return { state, response: response as unknown as VercelResponse }
}

test('compiled public API loads in native Node ESM without the development TS loader', () => {
  const base = resolve(process.cwd(), '.tmp-ui-review')
  mkdirSync(base, { recursive: true })
  const output = realpathSync(mkdtempSync(join(base, 'server-runtime-')))
  assert.ok(output.startsWith(realpathSync(base) + sep), 'Runtime fixture must stay inside the workspace QA directory')
  try {
    writeFileSync(join(output, 'package.json'), JSON.stringify({ type: 'module' }))
    // Follow the relative imports from the entry, so a new server module can't be missed.
    // Type-only imports are dropped by the transpiler and never reach the runtime.
    const queue = ['api/public.ts']
    const seen = new Set<string>()
    while (queue.length) {
      const file = queue.shift()!
      if (seen.has(file)) continue
      seen.add(file)
      const code = transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } }).outputText
      const destination = join(output, file.replace(/\.tsx?$/, '.js'))
      mkdirSync(dirname(destination), { recursive: true })
      writeFileSync(destination, code)
      for (const [, specifier] of code.matchAll(/(?:from\s*|import\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) {
        const target = join(dirname(file), specifier).replace(/\\/g, '/').replace(/\.js$/, '')
        const source = ['.ts', '.tsx'].map((ext) => target + ext).find((path) => existsSync(path))
        assert.ok(source, `${file} imports ${specifier}, which has no .ts source`)
        queue.push(source)
      }
    }
    const entry = pathToFileURL(join(output, 'api/public.js')).href
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `const module = await import(${JSON.stringify(entry)}); if (typeof module.default !== 'function') throw new Error('Missing API handler')`], {
      encoding: 'utf8', timeout: 20_000, env: { ...process.env, NODE_OPTIONS: '' },
    })
    assert.equal(result.status, 0, result.stderr || String(result.error || 'Native ESM import failed'))
  } finally {
    rmSync(output, { recursive: true, force: true })
  }
})

test('shared public API preserves contact validation and rejects unknown resources', async () => {
  for (const [resource, method, expected] of [['contact', 'GET', 405], ['contact', 'POST', 400], ['unknown', 'GET', 404]]) {
    const { state, response } = publicResponse()
    await publicApi({ method, query: { resource }, body: {} } as VercelRequest, response)
    assert.equal(state.status, expected)
  }
})

test('an article address with no post is a 404 page, not a copy of the home page', async () => {
  const { state, response } = publicResponse()
  // A malformed slug is rejected before any Sanity request; with no host, the 404 page falls back to inline HTML.
  await publicApi({ method: 'GET', query: { resource: 'blog-page', slug: 'Not A Slug!' }, headers: {} } as unknown as VercelRequest, response)
  assert.equal(state.status, 404)
  assert.equal(state.headers['Content-Type'], 'text/html; charset=utf-8')
  assert.match(String(state.body), /noindex/)
})

test('shared public API routes blog filters and forwards uncached validation errors', async () => {
  const { state, response } = publicResponse()
  await publicApi({ method: 'GET', query: { resource: 'blog' }, url: '/api/public?resource=blog&page=0' } as VercelRequest, response)
  assert.equal(state.status, 400)
  assert.equal(state.headers['Cache-Control'], 'no-store')
  assert.equal((state.body as { code: string }).code, 'INVALID_FILTER')
})

test('client uses the requested project, pinned API, CDN and published perspective', () => {
  process.env.SANITY_READ_TOKEN = 'private-test-token'
  const config = createBlogClient().config()
  assert.equal(config.projectId, 'fieudhlv')
  assert.equal(config.dataset, 'production')
  assert.equal(config.apiVersion, '2026-12-02')
  assert.equal(config.perspective, 'published')
  assert.equal(config.useCdn, true)
  assert.equal(config.token, 'private-test-token')
})

test('only GET is exposed and invalid inputs never query Sanity', async () => {
  const fail = async () => { throw new Error('unexpected upstream call') }
  const reader = source({ topics: fail, posts: fail, post: fail })
  const method = await handleBlogRequest('POST', '/api/blog', reader)
  assert.equal(method.status, 405)
  assert.equal(method.headers.Allow, 'GET')
  for (const query of ['page=0', 'page=-1', 'page=1.5', 'page=101', 'page=abc', 'slug=', 'slug=../draft', 'category=Bad/Category', `q=${'x'.repeat(121)}`]) {
    assert.equal((await handleBlogRequest('GET', `/api/blog?${query}`, reader)).status, 400, query)
  }
})

test('category lookup passes every matching reference ID into bounded search and pagination', async () => {
  const reader = source({
    topics: async category => {
      assert.equal(category, 'excel-tips')
      return { categories: [{ id: 'category-1', name: 'Excel tips', slug: 'excel-tips' }], categoryIds: ['category-1', 'category-2'] }
    },
    posts: async params => {
      assert.deepEqual(params, { category: 'excel-tips', categoryIds: ['category-1', 'category-2'], search: 'PDF*', start: 9, end: 18 })
      return { posts: [rawPost], total: 19 }
    },
  })
  const result = await handleBlogRequest('GET', '/api/blog?page=2&q=PDF&category=excel-tips&perspective=drafts', reader)
  assert.equal(result.status, 200)
  assert.equal(result.headers['Cache-Control'], 'public, max-age=0, s-maxage=60')
  const body = result.body as { posts: unknown[]; total: number; hasNextPage: boolean; page: number }
  assert.equal(body.posts.length, 1)
  assert.equal(body.total, 19)
  assert.equal(body.page, 2)
  assert.equal(body.hasNextPage, true)
  assert.doesNotMatch(JSON.stringify(body), /private-test-token/)
})

test('public empty dataset returns an empty successful listing', async () => {
  delete process.env.SANITY_READ_TOKEN
  assert.equal(createBlogClient().config().token, undefined)
  const result = await handleBlogRequest('GET', '/api/blog', source())
  assert.equal(result.status, 200)
  assert.deepEqual(result.body, { posts: [], categories: [], total: 0, page: 1, pageSize: 9, hasNextPage: false })
})

test('article resolves a slug and renders missing optional fields without errors', async () => {
  const result = await handleBlogRequest('GET', '/api/blog?slug=a-guide', source({ post: async slug => {
    assert.equal(slug, 'a-guide')
    return rawPost
  } }))
  assert.equal(result.status, 200)
  const body = result.body as { post: { slug: string; body: unknown[]; bodyText: string } }
  assert.equal(body.post.slug, 'a-guide')
  assert.deepEqual(body.post.body, [])
  assert.equal(body.post.bodyText, '')
})

test('missing/unpublished articles return an uncached 404', async () => {
  const result = await handleBlogRequest('GET', '/api/blog?slug=unpublished', source())
  assert.equal(result.status, 404)
  assert.equal(result.headers['Cache-Control'], 'no-store')
})

test('upstream failures never leak token or project internals to visitors', async () => {
  const fail = async () => { throw new Error('secret-project-token') }
  for (const query of ['', '?slug=a-guide']) {
    const result = await handleBlogRequest('GET', `/api/blog${query}`, source({ topics: fail, posts: fail, post: fail }))
    assert.equal(result.status, 502)
    assert.equal(result.headers['Cache-Control'], 'no-store')
    assert.doesNotMatch(JSON.stringify(result.body), /secret|token/)
  }
})

test('Portable Text preserves formatting, escapes HTML and blocks executable links', () => {
  assert.equal(safeContentUrl('javascript:alert(1)'), undefined)
  assert.equal(safeContentUrl('java\nscript:alert(1)'), undefined)
  assert.equal(safeContentUrl('data:text/html,test'), undefined)
  assert.equal(safeContentUrl('mailto:hello@example.com', true), undefined)
  assert.equal(safeContentUrl('/blog/a-guide'), '/blog/a-guide')
  const html = renderToStaticMarkup(<RichText value={[
    { _type: 'block', _key: 'heading', style: 'h1', markDefs: [], children: [{ _type: 'span', _key: 's1', text: 'Article section', marks: [] }] },
    { _type: 'block', _key: 'paragraph', style: 'normal', markDefs: [{ _type: 'link', _key: 'bad', href: 'javascript:alert(1)' }, { _type: 'link', _key: 'good', href: 'https://sanity.io' }], children: [
      { _type: 'span', _key: 's1', text: '<script>alert(1)</script>', marks: ['strong'] },
      { _type: 'span', _key: 's2', text: 'Unsafe', marks: ['bad'] },
      { _type: 'span', _key: 's3', text: 'Safe', marks: ['good'] },
    ] },
    { _type: 'block', _key: 'li', style: 'normal', listItem: 'bullet', level: 1, markDefs: [], children: [{ _type: 'span', _key: 's1', text: 'List item', marks: [] }] },
    { _type: 'table', _key: 'table', hasHeader: true, rows: [{ _type: 'tableRow', _key: 'r1', cells: ['Heading'] }, { _type: 'tableRow', _key: 'r2', cells: ['Cell'] }] },
    { _type: 'codeBlock', _key: 'code', code: '<script>example</script>' },
  ]} />)
  assert.match(html, /<h2>/)
  assert.doesNotMatch(html, /<h1>|<script>|javascript:/)
  assert.match(html, /<strong>/)
  assert.match(html, /&lt;script&gt;/)
  assert.match(html, /href="https:\/\/sanity.io"/)
  assert.match(html, /<ul><li>/)
  assert.match(html, /<th scope="col">Heading<\/th>/)
  assert.match(html, /<td>Cell<\/td>/)
})
