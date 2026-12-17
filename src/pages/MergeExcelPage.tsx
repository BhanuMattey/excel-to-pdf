import { useState } from 'react'
import BrowserTool, { bytesOf } from '../components/shared/BrowserTool'
import { XLSX_BLOB } from '../tools/browserFiles'
import type { MergeMode } from '../tools/excelMerge'

const MergeExcelPage = () => {
  const [mode, setMode] = useState<MergeMode>('stack')
  const [sharedHeader, setSharedHeader] = useState(true)

  return (
    <BrowserTool
      title="Merge Excel Files"
      description="Combine workbooks into one: stack the rows of monthly files into a single table, or keep every sheet. Colours, borders, formats and formulas are kept. Nothing is uploaded."
      accept={{
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
        'application/vnd.ms-excel': ['.xls'],
        'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm'],
        'text/csv': ['.csv'],
      }}
      fileLabel="Excel"
      formats=".xlsx in, .xlsx out"
      facts={[
        ['Accepts', 'Two or more .xlsx, .xls, .xlsm or .csv files'],
        ['Returns', 'One .xlsx workbook'],
        ['Limit', 'None: free, no account, as often as you like'],
        ['Privacy', 'Files never leave this device'],
      ]}
      minFiles={2}
      orderable
      actionLabel="Merge files"
      busyLabel="Merging"
      process={async (files) => {
        const { mergeWorkbooks } = await import('../tools/excelMerge')
        const inputs = await Promise.all(files.map(async (f) => ({ name: f.name, data: await bytesOf(f) })))
        return [{ blob: XLSX_BLOB(await mergeWorkbooks(inputs, mode, sharedHeader)), name: 'merged.xlsx' }]
      }}
    >
      {() => (
        <>
          <fieldset className="layout-choice">
            <legend>How to merge</legend>
            <div className="layout-options">
              <label><input type="radio" name="merge-mode" checked={mode === 'stack'} onChange={() => setMode('stack')} /> <span>Stack rows into one sheet</span></label>
              <label><input type="radio" name="merge-mode" checked={mode === 'sheets'} onChange={() => setMode('sheets')} /> <span>Keep every sheet</span></label>
            </div>
          </fieldset>
          {mode === 'stack' ? (
            <label className="layout-choice" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 'var(--step-small)' }}>
              <input type="checkbox" checked={sharedHeader} onChange={(e) => setSharedHeader(e.target.checked)} style={{ width: 17, height: 17, accentColor: 'var(--accent)' }} />
              The sheets share a header row (keep it once, match columns by name, add a Source file column)
            </label>
          ) : null}
          <p className="opt-hint" style={{ margin: 0 }}>
            {mode === 'stack'
              ? 'Uses every sheet, all on one sheet. A sheet that does not match the table, such as a summary or a page from a PDF, is copied below it just as it looks. Hidden sheets keep a hidden tab.'
              : 'Each sheet keeps its name; a repeated name gets its file name added.'}
          </p>
        </>
      )}
    </BrowserTool>
  )
}

export default MergeExcelPage
