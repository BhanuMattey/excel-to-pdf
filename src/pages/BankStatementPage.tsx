import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import SEO from '../components/SEO'
import ToolShell from '../components/shared/ToolShell'
import UploadBox from '../components/upload/UploadBox'
import { toolGuides } from '../content/toolGuides'
import { bankPages } from '../content/bankStatements'
import { BANK_HUB } from '../content/bankPaths'
import { breadcrumbs, faqPage, howTo, webApplication } from '../lib/schema'
import type { SheetMode } from '../services/api'

const FACTS: [string, string][] = [
  ['Accepts', '.pdf statements, downloaded or scanned'],
  ['Returns', '.xlsx, one row per transaction'],
  ['Free', 'Up to 5 pages and 5 MB a file'],
  ['Pro', 'Up to 15 pages and 50 MB a file'],
  ['Kept', 'Deleted from our servers after 24 hours'],
]

// PDF to Excel, set up for statements: every page goes onto one sheet by
// default, so the transactions read as one continuous list. Serves the hub
// and each bank's page; the copy comes from content/bankStatements.ts.
const BankStatementPage = () => {
  const { pathname } = useLocation()
  const page = bankPages.find((p) => p.path === pathname) ?? bankPages[0]
  const guide = toolGuides[page.path]
  const hub = bankPages[0]
  const [sheetMode, setSheetMode] = useState<SheetMode>('single')

  const trail: [string, string][] = page.path === BANK_HUB
    ? [['Home', '/'], [hub.h1, BANK_HUB]]
    : [['Home', '/'], [hub.h1, BANK_HUB], [page.h1, page.path]]

  return (
    <>
      <SEO
        title={guide.seoTitle}
        description={guide.metaDescription}
        canonical={page.path}
        schema={[
          webApplication({
            name: guide.appName,
            path: page.path,
            description: guide.metaDescription,
            featureList: [
              'Bank statement PDF to Excel (.xlsx)',
              'All pages on one sheet, one row per transaction',
              'Debits, credits and balances as numeric cells',
              'OCR for scanned and photographed statements',
              'Files deleted from the server within 24 hours',
            ],
          }),
          howTo(page.path, guide.howToTitle, guide.steps),
          faqPage(page.path, guide.faqs),
          breadcrumbs(trail),
        ]}
      />
      <ToolShell
        title={page.h1}
        description={page.intro}
        facts={FACTS}
        footLeft="Password-protected? Unlock it first"
        footRight=".pdf in, .xlsx out"
      >
        <UploadBox sheetMode={sheetMode} onSheetMode={setSheetMode} />
      </ToolShell>
    </>
  )
}

export default BankStatementPage
