import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import SEO from '../components/SEO'
import ToolShell from '../components/shared/ToolShell'
import UploadBox from '../components/upload/UploadBox'
import { toolGuides } from '../content/toolGuides'
import { breadcrumbs, faqPage, howTo, webApplication } from '../lib/schema'
import type { SheetMode } from '../services/api'

const TITLE = 'Bank Statement to Excel'

// PDF to Excel, set up for statements: every page goes onto one sheet by
// default, so the transactions read as one continuous list.
const BankStatementPage = () => {
  const { pathname } = useLocation()
  const guide = toolGuides['/bank-statement-to-excel']
  const [sheetMode, setSheetMode] = useState<SheetMode>('single')

  const facts: [string, string][] = [
    ['Accepts', '.pdf statements, downloaded or scanned'],
    ['Returns', '.xlsx, one row per transaction'],
    ['Free', 'Up to 5 pages and 5 MB a file'],
    ['Pro', 'Up to 15 pages and 50 MB a file'],
    ['Kept', 'Deleted from our servers after 24 hours'],
  ]

  return (
    <>
      <SEO
        title={guide.seoTitle}
        description={guide.metaDescription}
        canonical={pathname}
        schema={[
          webApplication({
            name: guide.appName,
            path: pathname,
            description: guide.metaDescription,
            featureList: [
              'Bank statement PDF to Excel (.xlsx)',
              'All pages on one sheet, one row per transaction',
              'Debits, credits and balances as numeric cells',
              'OCR for scanned and photographed statements',
              'Files deleted from the server within 24 hours',
            ],
          }),
          howTo(pathname, guide.howToTitle, guide.steps),
          faqPage(pathname, guide.faqs),
          breadcrumbs([['Home', '/'], [TITLE, pathname]]),
        ]}
      />
      <ToolShell
        title={TITLE}
        description="Turn a PDF bank statement into an Excel sheet with one row for each transaction, and amounts you can sum."
        facts={facts}
        footLeft="Password-protected? Unlock it first"
        footRight=".pdf in, .xlsx out"
      >
        <UploadBox sheetMode={sheetMode} onSheetMode={setSheetMode} />
      </ToolShell>
    </>
  )
}

export default BankStatementPage
