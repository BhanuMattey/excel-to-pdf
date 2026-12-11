import { useState } from 'react'
import BrowserTool, { stem } from '../components/shared/BrowserTool'
import { XLSX_BLOB, zipFiles } from '../tools/browserFiles'

const CsvToExcelPage = () => {
  const [together, setTogether] = useState(true)

  return (
    <BrowserTool
      title="CSV to Excel"
      description="Open CSV exports as real Excel workbooks: numbers become numbers, IDs with leading zeros stay intact, and any separator works. Nothing is uploaded."
      accept={{ 'text/csv': ['.csv'], 'text/tab-separated-values': ['.tsv'], 'text/plain': ['.txt'] }}
      fileLabel="CSV"
      formats=".csv in, .xlsx out"
      facts={[
        ['Accepts', '.csv, .tsv and .txt, separated by commas, semicolons, tabs or pipes'],
        ['Returns', '.xlsx with numbers as numeric cells'],
        ['Limit', 'None: free, no account, as often as you like'],
        ['Privacy', 'Files never leave this device'],
      ]}
      orderable
      actionLabel="Convert to Excel"
      busyLabel="Converting"
      process={async (files) => {
        const { csvsToWorkbook } = await import('../tools/sheetTools')
        const read = await Promise.all(files.map(async (f) => ({ name: f.name, text: await f.text() })))
        if (files.length === 1 || together) {
          const name = files.length === 1 ? `${stem(files[0].name)}.xlsx` : 'csv-files.xlsx'
          return [{ blob: XLSX_BLOB(csvsToWorkbook(read)), name }]
        }
        const books = read.map((f) => ({ name: `${stem(f.name)}.xlsx`, data: csvsToWorkbook([f]) }))
        return [{ blob: await zipFiles(books), name: 'csv-to-excel.zip' }]
      }}
    >
      {(files) => files.length > 1 && (
        <fieldset className="layout-choice">
          <legend>Several files</legend>
          <div className="layout-options">
            <label><input type="radio" name="csv-together" checked={together} onChange={() => setTogether(true)} /> <span>One workbook, a sheet for each file</span></label>
            <label><input type="radio" name="csv-together" checked={!together} onChange={() => setTogether(false)} /> <span>A workbook for each file</span></label>
          </div>
        </fieldset>
      )}
    </BrowserTool>
  )
}

export default CsvToExcelPage
