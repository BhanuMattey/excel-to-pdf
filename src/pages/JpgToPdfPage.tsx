import { useState } from 'react'
import BrowserTool, { stem } from '../components/shared/BrowserTool'
import { PDF_BLOB, toEmbeddable } from '../tools/browserFiles'
import type { PageSize } from '../tools/pdfTools'

const JpgToPdfPage = () => {
  const [pageSize, setPageSize] = useState<PageSize>('a4')
  const [margin, setMargin] = useState<'none' | 'small'>('small')

  return (
    <BrowserTool
      title="JPG to PDF"
      description="Turn photos and scans (JPG, PNG, WebP) into one PDF, a page for each image, in the order you set. Nothing is uploaded."
      accept={{ 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/gif': ['.gif'], 'image/bmp': ['.bmp'] }}
      fileLabel="image"
      formats=".jpg in, .pdf out"
      facts={[
        ['Accepts', '.jpg, .png, .webp, .gif and .bmp images'],
        ['Returns', 'One .pdf, a page for each image'],
        ['Limit', 'None: free, no account, as often as you like'],
        ['Privacy', 'Images never leave this device'],
      ]}
      orderable
      maxFileMB={50}
      actionLabel="Make PDF"
      busyLabel="Making PDF"
      process={async (files) => {
        const { imagesToPdf } = await import('../tools/pdfTools')
        const images = await Promise.all(files.map(toEmbeddable))
        const out = await imagesToPdf(images, { pageSize, marginPt: pageSize === 'fit' || margin === 'none' ? 0 : 28 })
        return [{ blob: PDF_BLOB(out), name: `${files.length === 1 ? stem(files[0].name) : 'images'}.pdf` }]
      }}
    >
      {() => (
        <>
          <div>
            <label className="field-label" htmlFor="jpg-page-size">Page size</label>
            <select id="jpg-page-size" className="field-select" value={pageSize} onChange={(e) => setPageSize(e.target.value as PageSize)}>
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="fit">Same size as each image</option>
            </select>
          </div>
          {pageSize !== 'fit' && (
            <fieldset className="layout-choice">
              <legend>Margin</legend>
              <div className="layout-options">
                <label><input type="radio" name="jpg-margin" checked={margin === 'small'} onChange={() => setMargin('small')} /> <span>Small margin</span></label>
                <label><input type="radio" name="jpg-margin" checked={margin === 'none'} onChange={() => setMargin('none')} /> <span>No margin</span></label>
              </div>
            </fieldset>
          )}
        </>
      )}
    </BrowserTool>
  )
}

export default JpgToPdfPage
