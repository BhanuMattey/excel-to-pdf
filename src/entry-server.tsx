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

export function render(url: string, blogSeed: Record<string, unknown> = {}): Promise<RenderResult> {
  setBlogSeed({ ...blogSeed })
  const helmetContext: { helmet?: any } = {}
  return new Promise((resolve, reject) => {
    let failed: unknown = null
    const stream = renderToPipeableStream(
      <HelmetProvider context={helmetContext}>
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
            const h = helmetContext.helmet
            const head = h
              ? ['title', 'priority', 'meta', 'link', 'script'].map((k) => h[k]?.toString() ?? '').join('\n    ')
              : ''
            resolve({ html: Buffer.concat(chunks).toString('utf8'), head })
          })
          stream.pipe(sink)
        },
        onShellError: reject,
        onError(error) { failed = error },
      },
    )
  })
}
