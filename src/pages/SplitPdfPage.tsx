import { useState } from 'react'
import BrowserTool, { bytesOf, stem } from '../components/shared/BrowserTool'
import { PDF_BLOB, zipFiles } from '../tools/browserFiles'
import type { PageRange } from '../tools/pdfTools'

type Mode = 'every' | 'ranges'

const SplitPdfPage = () => {
  const [mode, setMode] = useState<Mode>('ranges')
  const [text, setText] = useState('')
  const [pages, setPages] = useState<number | null>(null)
  const [error, setError] = useState('')

  const onFiles = async (files: File[]) => {
    setPages(null)
    setError('')
    if (!files[0]) return
    try {
      const { countPages } = await import('../tools/pdfTools')
      const n = await countPages(await bytesOf(files[0]), files[0].name)
      setPages(n)
      setText(n > 1 ? `1-${Math.ceil(n / 2)}, ${Math.ceil(n / 2) + 1}-${n}` : '1')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'This file could not be read.')
    }
  }

  return (
    <BrowserTool
      title="Split PDF"
      description="Cut a PDF into separate files: every page on its own, or the page ranges you type. Runs in your browser; nothing is uploaded."
      accept={{ 'application/pdf': ['.pdf'] }}
      fileLabel="PDF"
      formats=".pdf in, .pdf or .zip out"
      facts={[
        ['Accepts', 'One .pdf file'],
        ['Returns', 'A .pdf for each range, zipped when there are several'],
        ['Limit', 'None: free, no account, as often as you like'],
        ['Privacy', 'Files never leave this device'],
      ]}
      multiple={false}
      actionLabel="Split PDF"
      busyLabel="Splitting"
      onFilesChange={onFiles}
      process={async ([file]) => {
        const { everyPage, parseRanges, splitPdf, ToolInputError } = await import('../tools/pdfTools')
        if (!pages) throw new ToolInputError(error || 'This PDF could not be read.')
        let ranges: PageRange[]
        if (mode === 'every') ranges = everyPage(pages)
        else {
          const parsed = parseRanges(text, pages)
          if ('error' in parsed) throw new ToolInputError(parsed.error)
          ranges = parsed.ranges
        }
        const parts = await splitPdf(await bytesOf(file), ranges, file.name)
        const base = stem(file.name)
        const named = parts.map((data, i) => {
          const [a, b] = ranges[i]
          return { name: `${base}_${a === b ? `page_${a}` : `pages_${a}-${b}`}.pdf`, data }
        })
        if (named.length === 1) return [{ blob: PDF_BLOB(named[0].data), name: named[0].name }]
        return [{ blob: await zipFiles(named), name: `${base}_split.zip` }]
      }}
    >
      {() => (
        <>
          {pages !== null && <p className="t-small t-muted" style={{ margin: 0 }}>This PDF has <strong className="tabular">{pages}</strong> page{pages === 1 ? '' : 's'}.</p>}
          {error && <p className="opt-error" role="alert">{error}</p>}
          <fieldset className="layout-choice">
            <legend>How to split</legend>
            <div className="layout-options">
              <label><input type="radio" name="split-mode" checked={mode === 'ranges'} onChange={() => setMode('ranges')} /> <span>By page ranges</span></label>
              <label><input type="radio" name="split-mode" checked={mode === 'every'} onChange={() => setMode('every')} /> <span>Every page as its own PDF</span></label>
            </div>
          </fieldset>
          {mode === 'ranges' && (
            <div>
              <label className="field-label" htmlFor="split-ranges">Pages for each file</label>
              <input id="split-ranges" className="field-input" value={text} onChange={(e) => setText(e.target.value)} inputMode="numeric" autoComplete="off" aria-describedby="split-ranges-hint" />
              <p id="split-ranges-hint" className="opt-hint">Separate files with commas: <span className="tabular">1-3, 4, 5-8</span> makes three PDFs.</p>
            </div>
          )}
        </>
      )}
    </BrowserTool>
  )
}

export default SplitPdfPage
