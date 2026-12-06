import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { ArrowUpFromLine, Check, FileUp, Download, FileText, Loader2, RotateCcw, X } from 'lucide-react'
import toast from 'react-hot-toast'
import SEO from '../SEO'
import ToolShell from './ToolShell'
import ProgressBar from '../upload/ProgressBar'
import { downloadBlob, PlanLimitError } from '../../services/api'
import { conversionService, r2Service } from '../../services/db'
import { useAuth } from '../../context/AuthContext'
import { usePlan } from '../../context/PlanContext'
import { formatFileSize } from '../../utils/helpers'
import { getExcelMaxSize, getPdfMaxSize, LARGE_FILE_NOTICE_THRESHOLD } from '../../utils/uploadLimits'
import { withExcelAdvertisingSuffix } from '../../utils/fileNames'

interface ConversionPageProps {
  title: string
  description: string
  Icon: React.ElementType
  color?: 'purple' | 'green' | 'blue'
  serviceCall: (files: File[], onProgress: (pct: number) => void) => Promise<{ jobId: string; blob: Blob }[]>
  getOutputName: (name: string) => string
  fileType?: 'pdf' | 'excel' | 'word'
  accept?: Record<string, string[]>
  maxSizeMB?: number
}

const ACCEPTS = {
  pdf: '.pdf',
  excel: '.xlsx, .xls, .xlsm',
  word: '.docx, .doc, .rtf, .odt',
} as const

const ease = [0.16, 1, 0.3, 1] as const

const FILE_LABELS = { pdf: 'PDF', excel: 'Excel', word: 'Word' } as const

const DEFAULT_ACCEPT: Record<'pdf' | 'excel' | 'word', Record<string, string[]>> = {
  pdf: { 'application/pdf': ['.pdf'] },
  excel: {
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    'application/vnd.ms-excel': ['.xls'],
    'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm'],
  },
  word: {
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/msword': ['.doc'],
    'application/rtf': ['.rtf'],
    'text/rtf': ['.rtf'],
    'application/vnd.oasis.opendocument.text': ['.odt'],
  },
}

const ConversionPage = ({
  title,
  description,
  Icon,
  color = 'purple',
  serviceCall,
  getOutputName,
  fileType = 'pdf',
  accept,
  maxSizeMB = 5,
}: ConversionPageProps) => {
  const [files, setFiles] = useState<File[]>([])
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<{ jobId: string; blob: Blob }[]>([])
  const { isPro, planResolved } = usePlan()
  const { user, checkAndIncrementConversions, settleFailedConversion, refreshConversionCount, promptSignupIfUsedUp } = useAuth()

  // Pro: 50 MB per file (server cap); Free: the page's free limit (5 MB default).
  // While the plan fetch is pending, assume pro so pro users aren't falsely
  // rejected with the free cap during the loading window.
  const assumePro = isPro || !planResolved
  const maxSize = assumePro
    ? (fileType === 'excel' ? getExcelMaxSize(true) : getPdfMaxSize(true))
    : maxSizeMB * 1024 * 1024
  const fileLabel = FILE_LABELS[fileType]
  const defaultAccept = DEFAULT_ACCEPT[fileType]

  const onDrop = (accepted: File[]) => {
    if (!accepted.length) return
    setFiles(accepted)
    setResults([])
    setProgress(0)
    toast.success(`${accepted.length} file${accepted.length > 1 ? 's' : ''} ready`)
  }

  const onDropRejected = (rejections: { file: File; errors: readonly { code: string }[] }[]) => {
    rejections.forEach(({ file, errors }) => {
      if (errors[0]?.code === 'file-too-large') {
        toast.error(`${file.name} exceeds the ${formatFileSize(maxSize)} ${assumePro ? 'limit' : 'free limit'}.`)
        return
      }
      toast.error(`${file.name} is not a valid ${fileLabel} file.`)
    })
  }

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: accept ?? defaultAccept,
    multiple: true,
    maxSize,
    noClick: true,
  })

  const removeFile = (index: number) => {
    setFiles((current) => current.filter((_, i) => i !== index))
    setResults([])
    setProgress(0)
  }

  const handleProcess = async () => {
    if (!files.length) {
      toast.error('Please upload at least one file.')
      return
    }

    if (!planResolved) {
      toast('Checking your plan, one moment...')
      return
    }

    if (!checkAndIncrementConversions(files.length)) {
      toast.error('You have used your free conversions. Upgrade to continue.')
      return
    }

    setProcessing(true)
    setProgress(0)
    setResults([])

    const conversionRecords: { id: string }[] = []

    try {
      // Create DB records before processing so history shows even on failure.
      if (user) {
        for (const file of files) {
          try {
            const record = await conversionService.createConversion(user.id, file.name, file.size) as { id: string }
            conversionRecords.push(record)
          } catch (historyErr) {
            throw new Error(`Failed to save conversion history: ${historyErr instanceof Error ? historyErr.message : 'Unknown database error'}`)
          }
        }
      }

      const blobs = await serviceCall(files, setProgress)
      const processedBlobs = await Promise.all(
        blobs.map(async (result, index) => {
          const outputName = getOutputName(files[index]?.name || `file_${index + 1}`)
          if (!outputName.endsWith('.xlsx') && !outputName.endsWith('.xls')) return result
          const { formatExcelWorkbook } = await import('../../utils/excelFormatting')
          return {
            ...result,
            blob: await formatExcelWorkbook(result.blob),
          }
        })
      )
      setResults(processedBlobs)

      if (user && conversionRecords.length) {
        for (let i = 0; i < conversionRecords.length; i++) {
          const record = conversionRecords[i]
          const blob = processedBlobs[i]
          const outputName = getDownloadName(getOutputName(files[i]?.name || `file_${i + 1}`))
          try {
            const { key, url, expiresAt } = await r2Service.uploadFile(blob.blob, outputName)
            await conversionService.updateConversionStatus(record.id, 'completed', {
              outputUrl: url,
              r2Key: key,
              expiresAt,
            })
          } catch (r2Err) {
            console.error('[r2/upload] failed for', outputName, r2Err)
            await conversionService.updateConversionStatus(record.id, 'failed').catch(() => {})
            throw new Error(`Converted, but failed to store file in R2: ${r2Err instanceof Error ? r2Err.message : 'Unknown storage error'}`)
          }
        }
        await refreshConversionCount()
      }

      toast.success(`${processedBlobs.length} file${processedBlobs.length > 1 ? 's' : ''} converted.`)
    } catch (err) {
      settleFailedConversion(files.length, err)
      if (user && conversionRecords.length) {
        for (const record of conversionRecords) {
          await conversionService.updateConversionStatus(record.id, 'failed').catch(() => {})
        }
        await refreshConversionCount()
      }
      if (err instanceof PlanLimitError) {
        toast.error(err.message, { duration: 6000 })
      } else {
        toast.error(err instanceof Error ? err.message : 'Conversion failed.')
      }
    } finally {
      setProcessing(false)
    }
  }

  const handleDownload = async () => {
    for (let index = 0; index < results.length; index++) {
      const outputName = getDownloadName(getOutputName(files[index]?.name || `file_${index + 1}`))
      downloadBlob(results[index].blob, outputName)
    }
    toast.success('Download started.')
    promptSignupIfUsedUp()
  }

  const totalSize = files.reduce((sum, f) => sum + f.size, 0)
  const outputLabel = getOutputName(`file.${fileType === 'excel' ? 'xlsx' : fileType === 'word' ? 'docx' : 'pdf'}`).split('.').pop()
  const facts: [string, string][] = [
    ['Accepts', ACCEPTS[fileType]],
    ['Returns', `.${outputLabel}`],
    ['Free', fileType === 'pdf' ? `Up to 5 pages and ${maxSizeMB} MB a file` : `Up to ${maxSizeMB} MB a file`],
    ['Pro', fileType === 'pdf' ? 'Up to 15 pages and 50 MB a file' : 'Up to 50 MB a file'],
    ['Kept', 'Deleted from our servers after 24 hours'],
  ]

  return (
    <>
      <SEO
        title={`${title} Online Free — ExcelFromPDF`}
        description={description}
        schema={{
          '@type': 'SoftwareApplication',
          name: title,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          description,
        }}
      />
      <ToolShell title={title} description={description} facts={facts} footRight={`${ACCEPTS[fileType].split(',')[0]} in, .${outputLabel} out`}>
        <div {...getRootProps({ className: `dropzone${isDragActive ? ' is-drag' : ''}${processing ? ' is-busy' : ''}`, onClick: () => { if (!processing) open() } })}>
          <input {...getInputProps()} aria-label={`${fileLabel} files`} />
          <span className="dropzone-icon" aria-hidden="true"><FileUp size={26} strokeWidth={1.8} /></span>
          <p className="dropzone-title">
            {files.length ? `${files.length} file${files.length > 1 ? 's' : ''} selected` : `Drop ${fileLabel} files here`}
          </p>
          <p className="dropzone-note">
            {assumePro
              ? `Several files at once is fine${fileType === 'pdf' ? ', up to 15 pages' : ''} and ${formatFileSize(maxSize)} each.`
              : `Free uploads${fileType === 'pdf' ? ' up to 5 pages and' : ' up to'} ${formatFileSize(maxSize)} a file.`}
          </p>
          <div className="dropzone-actions">
            <motion.button type="button" whileTap={{ scale: 0.97 }} className="btn btn-tone" disabled={processing}
              onClick={(e) => { e.stopPropagation(); open() }}>
              <ArrowUpFromLine size={16} aria-hidden="true" /> {files.length ? 'Choose different files' : 'Choose files'}
            </motion.button>
          </div>
        </div>

        {files.length > 0 && (
          <ul className="file-list">
            <AnimatePresence initial={false}>
              {files.map((file, index) => (
                <motion.li
                  key={`${file.name}-${file.size}-${index}`}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease, delay: index * 0.04 } }}
                  exit={{ opacity: 0, x: -16, transition: { duration: 0.18 } }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    <FileText size={18} aria-hidden="true" style={{ flex: 'none', color: 'var(--accent)' }} />
                    <span style={{ minWidth: 0 }}>
                      <span className="file-name" style={{ display: 'block' }}>{file.name}</span>
                      <span className="file-size">{formatFileSize(file.size)}</span>
                    </span>
                  </span>
                  {!processing && (
                    <button type="button" className="icon-btn" onClick={() => removeFile(index)} aria-label={`Remove ${file.name}`}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}

        {processing && (
          <div aria-live="polite">
            <ProgressBar progress={progress} label="Converting" />
            {totalSize >= LARGE_FILE_NOTICE_THRESHOLD && (
              <p className="dropzone-limit">Large upload ({formatFileSize(totalSize)}): this can take a few minutes. Keep this tab open.</p>
            )}
          </div>
        )}

        <AnimatePresence>
          {!processing && results.length > 0 && (
            <motion.div className="result-note" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease } }} exit={{ opacity: 0 }} aria-live="polite">
              <strong><Check size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />Conversion complete</strong>
              {results.length} file{results.length > 1 ? 's are' : ' is'} ready to download.
            </motion.div>
          )}
        </AnimatePresence>

        <div className="work-actions">
          {!processing && results.length === 0 && (
            <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleProcess} disabled={!files.length || !planResolved} className="btn btn-accent">
              Start conversion
            </motion.button>
          )}
          {processing && (
            <button type="button" disabled className="btn btn-accent">
              <Loader2 size={18} className="animate-spin" aria-hidden="true" /> Converting
            </button>
          )}
          {!processing && results.length > 0 && (
            <>
              <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleDownload} className="btn btn-accent">
                <Download size={18} aria-hidden="true" /> Download {results.length > 1 ? 'files' : 'file'}
              </motion.button>
              <button type="button" onClick={() => { setFiles([]); setResults([]); setProgress(0) }} className="btn btn-tone">
                <RotateCcw size={16} aria-hidden="true" /> Convert more
              </button>
            </>
          )}
        </div>
      </ToolShell>
    </>
  )
}

function getDownloadName(fileName: string) {
  if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) return fileName
  return withExcelAdvertisingSuffix(fileName)
}

export default ConversionPage
