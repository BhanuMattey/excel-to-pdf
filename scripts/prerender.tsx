import React from 'react'
﻿import { readFileSync, writeFileSync } from 'node:fs'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import { HelmetProvider } from '../src/lib/helmet'
import LandingPage from '../src/pages/LandingPage'
import { splitHoisted } from '../src/entry-server'

// Keep the first paint in sync with the React homepage, including its styles.
const indexPath = new URL('../index.html', import.meta.url)
const template = readFileSync(indexPath, 'utf8')
const shellPattern = /<!-- app-shell:start -->[\s\S]*?<!-- app-shell:end -->/
if (!shellPattern.test(template)) throw new Error('Landing shell markers are missing from index.html')
// React 19 puts the page's head tags first; they are written into <head> by prerender-routes.mjs.
const { html: shell } = splitHoisted(renderToString(<HelmetProvider><StaticRouter location="/"><LandingPage /></StaticRouter></HelmetProvider>))
writeFileSync(indexPath, template.replace(shellPattern, () => `<!-- app-shell:start -->\n    <div id="root" data-route="/">${shell}</div>\n    <!-- app-shell:end -->`))
console.log('Landing first paint updated from React components.')
