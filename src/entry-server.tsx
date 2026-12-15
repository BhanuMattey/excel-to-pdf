// Build-time renderer (vite build --ssr). scripts/prerender-routes.mjs calls
// render() for every public route and writes the HTML into dist/, so search
// engines and AI crawlers that do not run JavaScript still get each page's
// own content, title, canonical and structured data.
import { PassThrough } from 'node:stream'
import React from 'react'
import { renderToPipeableStream } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { HelmetProvider } from './lib/helmet'
import { setBlogSeed } from './lib/blogSeed'
import App from './App'

export { handleBlogRequest } from './server/blog'
export { bankStatementPaths } from './content/bankPaths'
// For llms.txt, written from the same data the pages use so it cannot drift.
export { toolItems, toolGroups } from './components/layout/toolItems'
export { PRICES } from './lib/pricing'
export * as facts from './content/facts'
export { ANSWERS } from './components/home/Answers'

export interface RenderResult { html: string; head: string }

// React 19 writes each page's <title>, <meta> and <link> tags (from Helmet) at the very
// start of the rendered markup, for the browser's head. Split them off so the build can
// put them in <head>.
const HOISTED = /^(?:<(?:title|meta|link|base)\b[^>]*>(?:[^<]*<\/title>)?)+/
export function splitHoisted(markup: string) {
  const head = markup.match(HOISTED)?.[0] ?? ''
  return { head, html: markup.slice(head.length) }
}

// Marks the built head tags so src/main.tsx can remove them just before React renders its
// own; otherwise the page would carry two titles and keep the first page's after navigating.
export function markHead(head: string) {
  return head.replace(/<(title|meta|link|base)\b/g, '<$1 data-ssr-head=""').replace(/></g, '>\n    <')
}

export function render(url: string, blogSeed: Record<string, unknown> = {}): Promise<RenderResult> {
  setBlogSeed({ ...blogSeed })
  return new Promise((resolve, reject) => {
    let failed: unknown = null
    const stream = renderToPipeableStream(
      <HelmetProvider>
        <StaticRouter location={url}>
          <App />
        </StaticRouter>
      </HelmetProvider>,
      {
        // Wait for lazy pages and Suspense boundaries, so the full page is written.
        onAllReady() {
          if (failed) return reject(failed)
          const chunks: Buffer[] = []
          const sink = new PassThrough()
          sink.on('data', (chunk: Buffer) => chunks.push(chunk))
          sink.on('end', () => {
            const { head, html } = splitHoisted(Buffer.concat(chunks).toString('utf8'))
            resolve({ html, head: markHead(head) })
          })
          stream.pipe(sink)
        },
        onShellError: reject,
        onError(error) { failed = error },
      },
    )
  })
}
