import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useReveal } from './useReveal'

export const ANSWERS: [string, string][] = [
  ['Is it free to try?', 'Yes. You can convert three PDFs without an account and five with a free one. Free files can be up to 5 pages and 5 MB each, and no card is needed.'],
  ['What happens to my files?', 'They are used only to make your conversion and are deleted from our servers within 24 hours. Download the workbook before then.'],
  ['Does it read scanned PDFs?', 'Yes. Scanned pages go through OCR first, so a photographed or scanned statement still comes back as a table. Pro uses the more accurate OCR.'],
  ['How long can a PDF be?', 'Up to 5 pages a file on Free and up to 15 pages a file on Pro. For a longer document, split it into parts and upload them together.'],
  ['One sheet or several?', 'Your choice, made before uploading: one sheet for each page, or every page stacked into one combined sheet.'],
  ['Which tools are free?', 'Merge PDF, Split PDF, JPG to PDF, CSV to Excel and Merge Excel are free for good. They run in your browser, so your files never leave your device and there is no limit or account. The tools that read tables with OCR or convert Office files run on our servers: free to try, unlimited on Pro.'],
  ['Which files can I convert?', 'PDF to Excel (.xlsx), Excel (.xlsx, .xls, .xlsm) to PDF, PDF to Word (.docx) and Word to PDF. Bank statements, invoices and photos of tables become workbooks or CSV files. Auto Correct and Auto Deskew clean up scans, and Split Excel breaks a workbook up by column.'],
  ['Will the numbers be numbers?', 'Amounts, currency and percentages are written as numeric cells, so SUM and sorting work straight away instead of treating them as text.'],
  ['How do I pay, and can I stop?', 'Pro is paid through Razorpay, monthly or yearly. Cancel from your dashboard whenever you like; Pro stays on until the end of the period you paid for.'],
]

const Answers = () => {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)
  return (
    <section ref={ref} className="answers" aria-labelledby="answers-title" id="faq">
      <div className="answers-side" data-reveal>
        <h2 id="answers-title" className="t-head">Questions, answered.</h2>
        <p className="t-body t-muted">Something else? <Link to="/contact" className="text-link">Write to us</Link> and a person replies within 12 hours.</p>
      </div>
      <div className="answers-list" data-reveal="rows">
        {ANSWERS.map(([q, a]) => (
          <div className="answers-item" key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Answers
