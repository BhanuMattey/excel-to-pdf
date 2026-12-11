import React, { useCallback, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Footer from '../components/layout/Footer'
import PublicNavbar from '../components/layout/PublicNavbar'
import SEO from '../components/SEO'
import Hero from '../components/home/Hero'
import Stage from '../components/home/Stage'
import Capabilities, { type BlockId, type CapsState } from '../components/home/Capabilities'
import Showcase from '../components/home/Showcase'
import ToolSheet from '../components/home/ToolSheet'
import Answers, { ANSWERS } from '../components/home/Answers'
import { faqPage, organization, webApplication, website } from '../lib/schema'
import Closing from '../components/home/Closing'
import PlanFields, { type BillingCycle } from '../components/shared/PlanFields'
import type { StageView } from '../components/home/stage/data'
import { useCurrency } from '../hooks/useCurrency'

const HOME_DESCRIPTION = 'Convert PDF to Excel online for free. Bank statements, invoices and scanned tables become editable .xlsx files with real numbers. No signup; deleted in 24 hours.'

const homeSchema = [
  organization(),
  website(),
  webApplication({
    name: 'ExcelFromPDF PDF to Excel Converter',
    path: '/',
    description: HOME_DESCRIPTION,
    featureList: [
      'Convert PDF tables to editable Excel (.xlsx)',
      'OCR for scanned and photographed PDFs',
      'One sheet per page, or all pages on one sheet',
      'Amounts, currency and percentages kept as numbers',
      'Files deleted from the server within 24 hours',
      'Free in-browser tools: merge and split PDFs, JPG to PDF, CSV to Excel, merge Excel files',
    ],
  }),
  faqPage('/', ANSWERS),
]

const LandingPage = () => {
  const navigate = useNavigate()
  const [active, setActive] = useState<BlockId>('hero')
  const [caps, setCaps] = useState<CapsState>({ sheets: 'multiple', tilt: 7, rotation: 90, splitBy: 'region' })
  const [cycle, setCycle] = useState<BillingCycle>('monthly')
  const [currency, setCurrency] = useCurrency()

  const onChange = useCallback((patch: Partial<CapsState>) => setCaps((c) => ({ ...c, ...patch })), [])
  const onActive = useCallback((id: BlockId) => setActive(id), [])

  const view = useMemo<StageView>(() => {
    switch (active) {
      case 'sheets': return { kind: 'grid', sheets: caps.sheets }
      case 'deskew': return { kind: 'pdf', tilt: caps.tilt, rotation: 0 }
      case 'rotate': return { kind: 'pdf', tilt: 0, rotation: caps.rotation }
      case 'split': return { kind: 'split', by: caps.splitBy }
      default: return { kind: 'grid', sheets: 'multiple' }
    }
  }, [active, caps])

  return (
    <main className="landing">
      <SEO title="Free PDF to Excel Converter Online" description={HOME_DESCRIPTION} canonical="/" schema={homeSchema} />
      <div className="split">
        <div className="split-read">
          <PublicNavbar />
          <Hero />
          <Capabilities state={caps} onChange={onChange} onActive={onActive} />
        </div>
        <Stage view={view} />
      </div>

      <div>
        <ToolSheet />
        <Showcase />
        <section className="plans" aria-labelledby="plans-title" id="pricing">
          <div className="plans-head">
            <h2 id="plans-title" className="t-head">Pricing</h2>
            <p className="t-body">The browser tools are free for good. For the server tools, start on Free and move to Pro when PDFs become part of the week.</p>
          </div>
          <PlanFields
            cycle={cycle}
            onCycle={setCycle}
            currency={currency}
            onCurrency={setCurrency}
            onFree={() => navigate('/signup')}
            onPro={() => navigate('/pricing')}
            freeLabel="Create a free account"
            proLabel="Go Pro"
          />
        </section>
        <Answers />
        <Closing />
      </div>
      <Footer />
    </main>
  )
}

export default LandingPage
