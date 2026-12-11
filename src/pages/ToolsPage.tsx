import React from 'react'
import { useSearchParams } from 'react-router-dom'
import SEO, { SITE_URL } from '../components/SEO'
import { Navbar, Footer } from '../components/layout'
import ToolDirectory, { type TierFilter } from '../components/shared/ToolDirectory'
import { freeTools, toolItems } from '../components/layout/toolItems'
import { breadcrumbs } from '../lib/schema'

const DESCRIPTION = `All ${toolItems.length} ExcelFromPDF tools in one place: PDF to Excel, bank statements, invoices and OCR on our servers, plus ${freeTools.length} free tools that run in your browser, like Merge PDF and CSV to Excel.`

const schema = [
  {
    '@type': 'CollectionPage',
    '@id': `${SITE_URL}/tools#page`,
    url: `${SITE_URL}/tools`,
    name: 'All PDF and Excel tools',
    description: DESCRIPTION,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: toolItems.map((tool, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: tool.title,
        url: `${SITE_URL}${tool.path}`,
      })),
    },
  },
  breadcrumbs([['Home', '/'], ['All tools', '/tools']]),
]

const ToolsPage = () => {
  const [params] = useSearchParams()
  const show = params.get('show')
  const initial: TierFilter = show === 'free' || show === 'pro' ? show : 'all'

  return (
    <div className="page-shell">
      <SEO
        title="All PDF and Excel Tools, Free and Pro"
        description={DESCRIPTION}
        canonical="/tools"
        schema={schema}
      />
      <Navbar />
      <main>
        <section className="page-title" aria-labelledby="tools-page-title">
          <h1 id="tools-page-title" className="t-display" style={{ maxWidth: '14ch' }}>Every tool, and what it costs.</h1>
          <p>
            Of the {toolItems.length} tools, {freeTools.length} run in your browser and are free for good. The other{' '}
            {toolItems.length - freeTools.length} run on our servers, with OCR for scans: try them free, then go Pro when you need more.
          </p>
        </section>
        <section className="tools-section" style={{ marginTop: 0 }} aria-label="Tools">
          <ToolDirectory groupHeading="h2" initialFilter={initial} />
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default ToolsPage
