import { useState } from 'react'
import SEO from '../components/SEO'
import ToolShell from '../components/shared/ToolShell'
import UploadBox from '../components/upload/UploadBox'
import { toolGuides } from '../content/toolGuides'
import { breadcrumbs, faqPage, howTo, webApplication } from '../lib/schema'
import type { SheetMode } from '../services/api'

const PATH = '/invoice-to-excel'

const FACTS: [string, string][] = [
  ['Accepts', '.pdf invoices and bills, downloaded or scanned'],
  ['Returns', '.xlsx with the line items as rows'],
  ['Free', 'Up to 5 pages and 5 MB a file'],
  ['Pro', 'Up to 15 pages and 50 MB a file'],
  ['Kept', 'Deleted from our servers after 24 hours'],
]

// PDF to Excel, set up for invoices: one sheet per page by default, so each
// single-page invoice in a batch lands on its own tab.
const InvoiceToExcelPage = () => {
  const guide = toolGuides[PATH]
  const [sheetMode, setSheetMode] = useState<SheetMode>('multiple')
  return (
    <>
      <SEO
        title={guide.seoTitle}
        description={guide.metaDescription}
        canonical={PATH}
        schema={[
          webApplication({
            name: guide.appName,
            path: PATH,
            description: guide.metaDescription,
            featureList: [
              'Invoice and GST invoice PDF to Excel (.xlsx)',
              'Line items as rows: quantity, rate, taxable value and tax columns as numbers',
              'OCR for scanned and photographed invoices',
              'Several invoices in one go',
              'Files deleted from the server within 24 hours',
            ],
          }),
          howTo(PATH, guide.howToTitle, guide.steps),
          faqPage(PATH, guide.faqs),
          breadcrumbs([['Home', '/'], ['Invoice to Excel', PATH]]),
        ]}
      />
      <ToolShell
        title="Invoice to Excel"
        description="Turn PDF invoices and GST bills into Excel: the line items come out as rows, with quantities, rates and tax amounts as numbers you can total."
        facts={FACTS}
        footRight=".pdf in, .xlsx out"
      >
        <UploadBox sheetMode={sheetMode} onSheetMode={setSheetMode} />
      </ToolShell>
    </>
  )
}

export default InvoiceToExcelPage
