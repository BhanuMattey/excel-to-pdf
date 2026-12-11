import BrowserTool, { bytesOf, stem } from '../components/shared/BrowserTool'
import { PDF_BLOB } from '../tools/browserFiles'

const MergePdfPage = () => (
  <BrowserTool
    title="Merge PDF"
    description="Join several PDFs into one file, in the order you set. It all happens in your browser, so nothing is uploaded."
    accept={{ 'application/pdf': ['.pdf'] }}
    fileLabel="PDF"
    formats=".pdf in, .pdf out"
    facts={[
      ['Accepts', 'Two or more .pdf files'],
      ['Returns', 'One .pdf with every page, in your order'],
      ['Limit', 'None: free, no account, as often as you like'],
      ['Privacy', 'Files never leave this device'],
    ]}
    minFiles={2}
    orderable
    actionLabel="Merge PDFs"
    busyLabel="Merging"
    process={async (files) => {
      const { mergePdfs } = await import('../tools/pdfTools')
      const out = await mergePdfs(await Promise.all(files.map(async (f) => ({ name: f.name, bytes: await bytesOf(f) }))))
      return [{ blob: PDF_BLOB(out), name: `${stem(files[0].name)}-merged.pdf` }]
    }}
  />
)

export default MergePdfPage
