import { Sheet } from 'lucide-react'
import ConversionPage from '../components/shared/ConversionPage'
import { pdfService, type ProgressFn } from '../services/api'

// PDF to Excel on the conversion servers with every page on one sheet, then
// that sheet saved as CSV in the browser.
const toCsv = async (files: File[], onProgress: ProgressFn) => {
  const results = await pdfService.convertPdfToExcel(files, onProgress, { sheetMode: 'single' })
  const { workbookToCsv } = await import('../tools/sheetTools')
  return Promise.all(results.map(async (r) => {
    const csv = workbookToCsv(new Uint8Array(await r.blob.arrayBuffer()))
    return { jobId: r.jobId, blob: new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }) }
  }))
}

const PdfToCsvPage = () => (
  <ConversionPage
    title="PDF to CSV"
    description="Pull the tables out of a PDF as a CSV file, every page stacked into one list, ready for Google Sheets, a database or accounting software."
    Icon={Sheet}
    color="green"
    serviceCall={toCsv}
    getOutputName={(name) => name.replace(/\.pdf$/i, '.csv')}
    fileType="pdf"
    facts={[
      ['Accepts', '.pdf files, downloaded or scanned'],
      ['Returns', '.csv, UTF-8, every page in one list'],
      ['Free', 'Up to 5 pages and 5 MB a file'],
      ['Pro', 'Up to 15 pages and 50 MB a file'],
      ['Kept', 'Deleted from our servers after 24 hours'],
    ]}
  />
)

export default PdfToCsvPage
