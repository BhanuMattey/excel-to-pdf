import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import SEO from '../components/SEO'
import ToolShell from '../components/shared/ToolShell'
import ProgressBar from '../components/upload/ProgressBar'
import { ArrowUpFromLine, Check, FileUp, Download, FileSpreadsheet, Loader2, RotateCcw, X } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import { pdfService, downloadBlob } from '../services/api'
import { conversionService, r2Service } from '../services/db'
import { useAuth } from '../context/AuthContext'
import { usePlan } from '../context/PlanContext'
import { formatFileSize } from '../utils/helpers'
import { getExcelMaxSize } from '../utils/uploadLimits'

const ease = [0.16, 1, 0.3, 1] as const

interface FileConfig {
  id: number
  file: File
  sheetIndex: string
  columnIndex: string
}

interface SplitResult {
  fileName: string
  jobId: string
  blob: Blob
}

const SplitExcelPage = () => {
  const [files, setFiles] = useState<FileConfig[]>([])
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<SplitResult[]>([])
  const { isPro, planResolved } = usePlan()
  const { user, checkAndIncrementConversions, settleFailedConversion, refreshConversionCount, promptSignupIfUsedUp } = useAuth()
  // While the plan fetch is pending, assume pro so pro users aren't falsely
  // rejected with the free cap during the loading window.
  const assumePro = isPro || !planResolved
  const maxFileSize = getExcelMaxSize(assumePro)
  const freeLimitActive = !assumePro
  const freeLimitLabel = formatFileSize(maxFileSize)

  const validTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ]

  const isValidExcelFile = (selectedFile: File) =>
    validTypes.includes(selectedFile.type) ||
    selectedFile.name.toLowerCase().endsWith('.xlsx')

  const onDrop = (acceptedFiles: File[]) => {
    const newFiles = acceptedFiles
      .filter((selectedFile) => {
        if (isValidExcelFile(selectedFile)) return true
        toast.error(`${selectedFile.name} is not a valid Excel file.`)
        return false
      })
      .map((file, index) => ({
        id: Date.now() + index,
        file,
        sheetIndex: '1',
        columnIndex: '4',
      }))

    if (newFiles.length > 0) {
      setFiles((prev) => [...prev, ...newFiles])
      setResults([])
      setProgress(0)
      toast.success(`${newFiles.length} Excel file${newFiles.length > 1 ? 's' : ''} ready.`)
    }
  }

  const onDropRejected = (fileRejections: { file: File; errors: readonly { code: string }[] }[]) => {
    fileRejections.forEach(({ file, errors }) => {
      if (errors[0]?.code === 'file-too-large') {
        toast.error(`${file.name} exceeds the ${freeLimitLabel} ${freeLimitActive ? 'free limit' : 'limit'}.`)
        return
      }
      toast.error(`${file.name} is not a valid Excel file.`)
    })
  }

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
    multiple: true,
    maxSize: maxFileSize,
    noClick: true,
  })

  const updateFileConfig = (id: number, field: keyof FileConfig, value: string) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, [field]: value } : f)))
  }

  const removeFile = (id: number) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
    setResults([])
    setProgress(0)
  }

  const handleProcess = async () => {
    if (files.length === 0) {
      toast.error('Please upload at least one Excel file.')
      return
    }

    if (freeLimitActive && files.some((fileConfig) => fileConfig.file.size > maxFileSize)) {
      toast.error(`Free users can upload Excel files up to ${freeLimitLabel}.`)
      return
    }

    const xlsFiles = files.filter((fc) => fc.file.name.toLowerCase().endsWith('.xls') && !fc.file.name.toLowerCase().endsWith('.xlsx'))
    if (xlsFiles.length > 0) {
      toast.error('Split only supports .xlsx files. Please convert your .xls file to .xlsx first (open in Excel → Save As → .xlsx).')
      return
    }

    for (const fileConfig of files) {
      const sheet = parseInt(fileConfig.sheetIndex)
      const column = parseInt(fileConfig.columnIndex)
      if (!fileConfig.sheetIndex.trim() || Number.isNaN(sheet) || sheet < 1) {
        toast.error(`Invalid sheet index for ${fileConfig.file.name}.`)
        return
      }
      if (!fileConfig.columnIndex.trim() || Number.isNaN(column) || column < 1) {
        toast.error(`Invalid column index for ${fileConfig.file.name}.`)
        return
      }
    }

    if (!planResolved) {
      toast('Checking your plan, one moment...')
      return
    }

    if (!isPro && !checkAndIncrementConversions(files.length)) {
      toast.error('You have used your free conversions. Upgrade to continue.')
      return
    }

    setProcessing(true)
    setProgress(0)
    setResults([])

    const conversionRecords: { id: string; fileConfig: typeof files[0] }[] = []

    try {
      // Create DB records upfront so history is populated.
      if (user) {
        for (const fileConfig of files) {
          try {
            const record = await conversionService.createConversion(user.id, fileConfig.file.name, fileConfig.file.size) as { id: string }
            conversionRecords.push({ id: record.id, fileConfig })
          } catch (historyErr) {
            throw new Error(`Failed to save conversion history: ${historyErr instanceof Error ? historyErr.message : 'Unknown database error'}`)
          }
        }
      }

      const processedResults: SplitResult[] = []
      const totalFiles = files.length
      const { formatExcelFilesInZip } = await import('../utils/excelFormatting')

      for (let i = 0; i < files.length; i++) {
        const fileConfig = files[i]
        setProgress(Math.floor((i / totalFiles) * 100))

        const result = await pdfService.splitExcel(
          fileConfig.file,
          parseInt(fileConfig.sheetIndex),
          parseInt(fileConfig.columnIndex),
          (fileProgress) => {
            setProgress(Math.floor(((i + fileProgress / 100) / totalFiles) * 100))
          }
        )

        if (result) {
          processedResults.push({
            fileName: fileConfig.file.name,
            jobId: result.jobId,
            blob: await formatExcelFilesInZip(result.blob),
          })
        }
      }

      setProgress(100)
      setResults(processedResults)

      if (user && conversionRecords.length) {
        for (let i = 0; i < conversionRecords.length; i++) {
          const rec = conversionRecords[i]
          const result = processedResults[i]
          if (result) {
            const zipName = result.fileName.replace(/\.(xlsx|xls)$/i, '_split.zip')
            try {
              const { key, url, expiresAt } = await r2Service.uploadFile(result.blob, zipName)
              await conversionService.updateConversionStatus(rec.id, 'completed', {
                outputUrl: url,
                r2Key: key,
                expiresAt,
              })
            } catch (r2Err) {
              console.error('[r2/upload] failed for', zipName, r2Err)
              await conversionService.updateConversionStatus(rec.id, 'failed').catch(() => {})
              throw new Error(`Split completed, but failed to store file in R2: ${r2Err instanceof Error ? r2Err.message : 'Unknown storage error'}`)
            }
          } else {
            await conversionService.updateConversionStatus(rec.id, 'completed').catch(() => {})
          }
        }
        await refreshConversionCount()
      }

      toast.success(`Successfully split ${processedResults.length} Excel file${processedResults.length > 1 ? 's' : ''}.`)
    } catch (error) {
      settleFailedConversion(files.length, error)
      if (user && conversionRecords.length) {
        for (const rec of conversionRecords) {
          await conversionService.updateConversionStatus(rec.id, 'failed').catch(() => {})
        }
        await refreshConversionCount()
      }
      toast.error(error instanceof Error ? error.message : 'Failed to split Excel files.')
    } finally {
      setProcessing(false)
    }
  }

  const handleDownload = async (blob: Blob, fileName: string) => {
    downloadBlob(blob, fileName.replace(/\.(xlsx|xls)$/i, '_split.zip'))
  }

  const handleDownloadAll = () => {
    results.forEach((result) => handleDownload(result.blob, result.fileName))
    promptSignupIfUsedUp()
  }

  return (
    <>
      <SEO
        title="Split Excel File Online Free — ExcelFromPDF"
        description="Split large Excel files by sheet or row count. Download individual sheets as separate .xlsx files. Free, no signup needed."
        canonical="/split-excel"
        schema={{
          '@type': 'SoftwareApplication',
          name: 'Split Excel File',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description: 'Split large Excel files by sheet or row count.',
        }}
      />
      <ToolShell
        title="Split Excel by any column."
        description="Choose a sheet and a column. You get one workbook for every value in it, packed into a ZIP."
        facts={[
          ['Accepts', '.xlsx'],
          ['Returns', 'A .zip of .xlsx files'],
          ['Free', `Up to ${formatFileSize(getExcelMaxSize(false))} a file`],
          ['Pro', 'Up to 50 MB a file'],
          ['Kept', 'Deleted from our servers after 24 hours'],
        ]}
        footRight=".xlsx in, .zip out"
      >
        <div {...getRootProps({ className: `dropzone${isDragActive ? ' is-drag' : ''}${processing ? ' is-busy' : ''}`, onClick: () => { if (!processing) open() } })}>
          <input {...getInputProps()} aria-label="Excel files" />
          <span className="dropzone-icon" aria-hidden="true"><FileUp size={26} strokeWidth={1.8} /></span>
          <p className="dropzone-title">
            {files.length ? `${files.length} workbook${files.length > 1 ? 's' : ''} added` : 'Drop Excel files here'}
          </p>
          <p className="dropzone-note">
            {freeLimitActive ? `.xlsx files up to ${freeLimitLabel} each on Free.` : `.xlsx files up to ${freeLimitLabel} each.`}
          </p>
          <div className="dropzone-actions">
            <motion.button type="button" whileTap={{ scale: 0.97 }} className="btn btn-tone" disabled={processing}
              onClick={(e) => { e.stopPropagation(); open() }}>
              <ArrowUpFromLine size={16} aria-hidden="true" /> {files.length ? 'Add more files' : 'Choose files'}
            </motion.button>
          </div>
        </div>

        {files.length > 0 && results.length === 0 && (
          <ul className="file-list">
            <AnimatePresence initial={false}>
              {files.map((fileConfig) => (
                <motion.li
                  key={fileConfig.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease } }}
                  exit={{ opacity: 0, x: -16, transition: { duration: 0.18 } }}
                  style={{ flexDirection: 'column', alignItems: 'stretch' }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <FileSpreadsheet size={18} aria-hidden="true" style={{ flex: 'none', color: 'var(--accent)' }} />
                      <span style={{ minWidth: 0 }}>
                        <span className="file-name" style={{ display: 'block' }}>{fileConfig.file.name}</span>
                        <span className="file-size">{formatFileSize(fileConfig.file.size)}</span>
                      </span>
                    </span>
                    {!processing && (
                      <button type="button" className="icon-btn" onClick={() => removeFile(fileConfig.id)} aria-label={`Remove ${fileConfig.file.name}`}>
                        <X size={16} aria-hidden="true" />
                      </button>
                    )}
                  </span>
                  <span style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 12 }}>
                    <label>
                      <span className="field-label">Sheet number</span>
                      <input
                        type="number"
                        min="1"
                        value={fileConfig.sheetIndex}
                        onChange={(e) => updateFileConfig(fileConfig.id, 'sheetIndex', e.target.value)}
                        className="field-input"
                        aria-describedby={`split-help-${fileConfig.id}`}
                      />
                    </label>
                    <label>
                      <span className="field-label">Column number</span>
                      <input
                        type="number"
                        min="1"
                        value={fileConfig.columnIndex}
                        onChange={(e) => updateFileConfig(fileConfig.id, 'columnIndex', e.target.value)}
                        className="field-input"
                        aria-describedby={`split-help-${fileConfig.id}`}
                      />
                    </label>
                  </span>
                  <span id={`split-help-${fileConfig.id}`} className="file-size" style={{ marginTop: 8 }}>
                    Sheet 1 is the first worksheet. Column 1 is A, 2 is B, 3 is C.
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        {processing && (
          <div aria-live="polite">
            <ProgressBar progress={progress} label="Splitting" />
          </div>
        )}

        <AnimatePresence>
          {!processing && results.length > 0 && (
            <motion.div className="result-note" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease } }} exit={{ opacity: 0 }} aria-live="polite">
              <strong><Check size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />Split complete</strong>
              {results.length} ZIP file{results.length > 1 ? 's are' : ' is'} ready to download.
            </motion.div>
          )}
        </AnimatePresence>

        <div className="work-actions">
          {!processing && results.length === 0 && (
            <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleProcess} disabled={files.length === 0 || !planResolved} className="btn btn-accent">
              Split files
            </motion.button>
          )}
          {processing && (
            <button type="button" disabled className="btn btn-accent">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Splitting
            </button>
          )}
          {!processing && results.length > 0 && (
            <>
              <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleDownloadAll} className="btn btn-accent">
                <Download size={18} aria-hidden="true" /> Download ZIP files
              </motion.button>
              <button type="button" onClick={() => { setFiles([]); setResults([]); setProgress(0) }} className="btn btn-tone">
                <RotateCcw size={16} aria-hidden="true" /> Split more
              </button>
            </>
          )}
        </div>
      </ToolShell>
    </>
  )
}

export default SplitExcelPage
