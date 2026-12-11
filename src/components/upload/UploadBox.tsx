import { useCallback, useEffect, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, Download, Loader2, RotateCcw, X } from 'lucide-react'
import toast from 'react-hot-toast'
import type { SheetMode } from '../../services/api'
import { useUpload } from '../../hooks/useUpload'
import { usePlan } from '../../context/PlanContext'
import { formatFileSize } from '../../utils/helpers'
import { FREE_PDF_SIZE_LIMIT, DEFAULT_PRO_PDF_SIZE_LIMIT, LARGE_FILE_NOTICE_THRESHOLD } from '../../utils/uploadLimits'
import ProgressBar from './ProgressBar'
import { IdleFace, LayoutChoice, SafeNote } from './ConverterParts'

const FACTS = [
  'Tables are found by where the text sits on each page, not by guessing.',
  'Pages of a long PDF are read in parallel.',
  'Merged header cells stay merged in the workbook.',
  'Currency and percentages arrive as numbers, ready to sum.',
  'Scanned pages are read with OCR before the table is rebuilt.',
  'Column widths follow the layout of the original page.',
  'Header rows stay at the top of each sheet.',
  'Your files are deleted from our servers after 24 hours.',
  'Sheets keep the same order as the pages of the PDF.',
]

function useCyclingFact(active: boolean) {
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setIndex((i) => (i + 1) % FACTS.length), 4500)
    return () => clearInterval(id)
  }, [active])
  return FACTS[index]
}

const ease = [0.16, 1, 0.3, 1] as const
const face = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
}

interface UploadBoxProps {
  openOnMount?: boolean
  sheetMode?: SheetMode
  onSheetMode?: (m: SheetMode) => void
}

const UploadBox = ({ openOnMount = false, sheetMode: sheetModeProp, onSheetMode }: UploadBoxProps) => {
  const { isPro, planResolved } = usePlan()
  const {
    progress, currentFiles, error, uploadFile, downloadFile, reset,
    isIdle, isUploading, isProcessing, isSuccess, isError,
  } = useUpload()
  const fact = useCyclingFact(isUploading || isProcessing)
  const [localMode, setLocalMode] = useState<SheetMode>('multiple')
  const sheetMode = sheetModeProp ?? localMode
  const setSheetMode = onSheetMode ?? setLocalMode

  // While the plan is still being fetched, don't enforce the free cap — a pro
  // user dropping a file in that window must not be rejected with "free limit".
  const assumePro = isPro || !planResolved
  const maxSize = assumePro
    ? parseInt(import.meta.env.VITE_MAX_FILE_SIZE || String(DEFAULT_PRO_PDF_SIZE_LIMIT))
    : FREE_PDF_SIZE_LIMIT

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) uploadFile(acceptedFiles, sheetMode)
  }, [uploadFile, sheetMode])

  const onDropRejected = useCallback((fileRejections: { file: File; errors: readonly { code: string }[] }[]) => {
    fileRejections.forEach(({ file, errors }) => {
      if (errors[0]?.code === 'file-too-large') {
        toast.error(`${file.name} is over the ${formatFileSize(maxSize)} ${assumePro ? 'limit' : 'free limit'}.`)
        return
      }
      toast.error(`${file.name} is not a PDF.`)
    })
  }, [maxSize, assumePro])

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: { 'application/pdf': ['.pdf'] },
    maxSize,
    multiple: true,
    noClick: true,
    noKeyboard: true,
    disabled: !isIdle,
  })

  useEffect(() => {
    if (openOnMount) open()
    // Only on first mount: the visitor pressed the placeholder.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const totalSize = currentFiles.reduce((s, f) => s + f.size, 0)
  const limitNote = assumePro
    ? `Up to 15 pages and ${formatFileSize(maxSize)} per file`
    : `Free: up to 5 pages and ${formatFileSize(maxSize)} per file. Pro: up to 15 pages and 50 MB.`

  return (
    <div className="converter" data-ui>
      <div
        {...getRootProps({
          className: `dropzone${isDragActive ? ' is-drag' : ''}${isIdle ? '' : ' is-busy'}`,
          onClick: () => { if (isIdle) open() },
        })}
        aria-live="polite"
      >
        <input {...getInputProps()} aria-label="PDF files" />

        <AnimatePresence>
          {isDragActive && (
            <motion.div className="dropzone-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              Release to convert
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {isIdle && (
            <motion.div key="idle" className="dropzone-face" {...face}>
              <IdleFace limitNote={limitNote} onChoose={(e) => { e.stopPropagation(); open() }} />
            </motion.div>
          )}

          {(isUploading || isProcessing) && (
            <motion.div key="busy" className="dropzone-face" {...face}>
              <span className="dropzone-icon"><Loader2 size={26} className="animate-spin" aria-hidden="true" /></span>
              <p className="dropzone-title">{isUploading ? 'Uploading your PDFs' : 'Building your workbook'}</p>
              <p className="dropzone-note tabular">
                {currentFiles.length} file{currentFiles.length === 1 ? '' : 's'} · {formatFileSize(totalSize)}
              </p>
              <ProgressBar progress={progress} label={isUploading ? 'Uploading' : 'Converting'} />
              {totalSize >= LARGE_FILE_NOTICE_THRESHOLD && (
                <p className="dropzone-limit">Large upload: this can take a few minutes. Keep this tab open.</p>
              )}
              <AnimatePresence mode="wait">
                <motion.p
                  key={fact}
                  className="dropzone-limit"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.4 }}
                >
                  {fact}
                </motion.p>
              </AnimatePresence>
            </motion.div>
          )}

          {isSuccess && (
            <motion.div key="done" className="dropzone-face" {...face}>
              <span className="dropzone-icon is-done"><Check size={26} aria-hidden="true" /></span>
              <p className="dropzone-title">
                {currentFiles.length === 1 ? 'Your workbook is ready' : `${currentFiles.length} workbooks are ready`}
              </p>
              <p className="dropzone-note">Download now. Copies are deleted after 24 hours.</p>
              <div className="dropzone-actions">
                <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={downloadFile} className="btn btn-accent">
                  <Download size={18} aria-hidden="true" /> Download {currentFiles.length === 1 ? 'Excel file' : 'all'}
                </motion.button>
                <button type="button" onClick={reset} className="btn btn-tone">
                  <RotateCcw size={16} aria-hidden="true" /> Convert more
                </button>
              </div>
            </motion.div>
          )}

          {isError && (
            <motion.div key="error" className="dropzone-face" {...face}>
              <span className="dropzone-icon is-error"><X size={26} aria-hidden="true" /></span>
              <p className="dropzone-title">That file didn't convert</p>
              <p className="dropzone-note error-text">{error}</p>
              <div className="dropzone-actions">
                <button type="button" onClick={reset} className="btn btn-accent">Try again</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="converter-foot">
        <LayoutChoice value={sheetMode} onChange={setSheetMode} disabled={!isIdle} />
        <SafeNote />
      </div>
    </div>
  )
}

export default UploadBox
