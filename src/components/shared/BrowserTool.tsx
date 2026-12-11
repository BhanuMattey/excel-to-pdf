import React, { useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { ArrowDown, ArrowUp, ArrowUpFromLine, Check, Download, FileUp, Loader2, RotateCcw, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useLocation } from 'react-router-dom'
import SEO from '../SEO'
import ToolShell from './ToolShell'
import { toolGuides } from '../../content/toolGuides'
import { breadcrumbs, faqPage, howTo, webApplication } from '../../lib/schema'
import { downloadBlob } from '../../services/api'
import { formatFileSize } from '../../utils/helpers'
import { ToolInputError } from '../../tools/pdfTools'

export interface ToolOutput { blob: Blob; name: string }

interface BrowserToolProps {
  title: string
  description: string
  /** What the dropzone takes, for react-dropzone and the input's accept list. */
  accept: Record<string, string[]>
  /** Short noun for the files, e.g. "PDF" or "CSV". */
  fileLabel: string
  /** Format line for the workspace footer, e.g. ".pdf in, .pdf out". */
  formats: string
  facts: [string, string][]
  multiple?: boolean
  /** Fewest files the action needs (merge needs two). */
  minFiles?: number
  /** Show up and down buttons so the order of the files can be changed. */
  orderable?: boolean
  maxFileMB?: number
  actionLabel: string
  busyLabel?: string
  process: (files: File[]) => Promise<ToolOutput[]>
  /** Settings shown under the file list once files are added. */
  children?: (files: File[]) => React.ReactNode
  onFilesChange?: (files: File[]) => void
}

// The frame for tools that run entirely in the browser: drop files, set the
// options, press the button, download. Nothing is uploaded, so there is no
// account, no limit on how often, and no history.
const BrowserTool = ({
  title, description, accept, fileLabel, formats, facts, multiple = true, minFiles = 1, orderable = false,
  maxFileMB = 100, actionLabel, busyLabel = 'Working', process, children, onFilesChange,
}: BrowserToolProps) => {
  const { pathname } = useLocation()
  const guide = toolGuides[pathname]
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [outputs, setOutputs] = useState<ToolOutput[]>([])

  const update = (next: File[]) => {
    setFiles(next)
    setOutputs([])
    onFilesChange?.(next)
  }

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept,
    multiple,
    maxSize: maxFileMB * 1024 * 1024,
    noClick: true,
    onDrop: (accepted) => {
      if (!accepted.length) return
      update(multiple ? [...files, ...accepted] : accepted.slice(0, 1))
    },
    onDropRejected: (rejections) => {
      rejections.forEach(({ file, errors }) => {
        toast.error(errors[0]?.code === 'file-too-large'
          ? `${file.name} is over ${maxFileMB} MB.`
          : `${file.name} is not a ${fileLabel} file.`)
      })
    },
  })

  const move = (from: number, to: number) => {
    if (to < 0 || to >= files.length) return
    const next = [...files]
    const [f] = next.splice(from, 1)
    next.splice(to, 0, f)
    update(next)
  }

  const run = async () => {
    if (files.length < minFiles) {
      toast.error(minFiles > 1 ? `Add at least ${minFiles} ${fileLabel} files.` : `Add a ${fileLabel} file first.`)
      return
    }
    setBusy(true)
    setOutputs([])
    try {
      const result = await process(files)
      setOutputs(result)
    } catch (err) {
      toast.error(err instanceof ToolInputError ? err.message : 'Something went wrong. Check the files and try again.', { duration: 6000 })
    } finally {
      setBusy(false)
    }
  }

  const downloadAll = () => {
    outputs.forEach((o) => downloadBlob(o.blob, o.name))
  }

  const ready = files.length >= minFiles

  return (
    <>
      {guide ? (
        <SEO
          title={guide.seoTitle}
          description={guide.metaDescription}
          canonical={pathname}
          schema={[
            webApplication({ name: guide.appName, path: pathname, description: guide.metaDescription, freeOnly: true }),
            howTo(pathname, guide.howToTitle, guide.steps),
            faqPage(pathname, guide.faqs),
            breadcrumbs([['Home', '/'], [title, pathname]]),
          ]}
        />
      ) : (
        <SEO title={`${title} Online Free`} description={description} canonical={pathname} />
      )}
      <ToolShell title={title} description={description} facts={facts} footLeft="Runs in your browser: nothing is uploaded" footRight={formats} tier="free">
        <div {...getRootProps({ className: `dropzone${isDragActive ? ' is-drag' : ''}${busy ? ' is-busy' : ''}`, onClick: () => { if (!busy) open() } })}>
          <input {...getInputProps()} aria-label={`${fileLabel} files`} />
          <span className="dropzone-icon" aria-hidden="true"><FileUp size={26} strokeWidth={1.8} /></span>
          <p className="dropzone-title">
            {files.length ? `${files.length} file${files.length > 1 ? 's' : ''} added` : `Drop ${fileLabel} files here`}
          </p>
          <p className="dropzone-note">
            {multiple ? `Add as many as you like, up to ${maxFileMB} MB each.` : `One file, up to ${maxFileMB} MB.`} They stay on this device.
          </p>
          <div className="dropzone-actions">
            <button type="button" className="btn btn-tone" disabled={busy} onClick={(e) => { e.stopPropagation(); open() }}>
              <ArrowUpFromLine size={16} aria-hidden="true" /> {files.length && multiple ? 'Add more files' : files.length ? 'Choose a different file' : 'Choose files'}
            </button>
          </div>
        </div>

        {files.length > 0 && (
          <ol className="file-list" aria-label="Files, in order">
            {files.map((file, i) => (
              <li key={`${file.name}-${file.size}-${file.lastModified}-${i}`}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  {orderable && <span className="file-order tabular" aria-hidden="true">{i + 1}</span>}
                  <span style={{ minWidth: 0 }}>
                    <span className="file-name" style={{ display: 'block' }}>{file.name}</span>
                    <span className="file-size">{formatFileSize(file.size)}</span>
                  </span>
                </span>
                {!busy && (
                  <span style={{ display: 'flex', flex: 'none' }}>
                    {orderable && files.length > 1 && (
                      <>
                        <button type="button" className="icon-btn" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label={`Move ${file.name} up`}>
                          <ArrowUp size={16} aria-hidden="true" />
                        </button>
                        <button type="button" className="icon-btn" onClick={() => move(i, i + 1)} disabled={i === files.length - 1} aria-label={`Move ${file.name} down`}>
                          <ArrowDown size={16} aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <button type="button" className="icon-btn" onClick={() => update(files.filter((_, j) => j !== i))} aria-label={`Remove ${file.name}`}>
                      <X size={16} aria-hidden="true" />
                    </button>
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}

        {files.length > 0 && children && <div className="tool-options">{children(files)}</div>}

        {outputs.length > 0 && !busy && (
          <div className="result-note" aria-live="polite">
            <strong><Check size={16} aria-hidden="true" style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} />Done</strong>
            {outputs.length === 1 ? `${outputs[0].name} is ready.` : `${outputs.length} files are ready.`}
          </div>
        )}

        <div className="work-actions">
          {outputs.length === 0 && (
            <button type="button" className="btn btn-accent" onClick={run} disabled={busy || !ready}>
              {busy ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" /> {busyLabel}</> : actionLabel}
            </button>
          )}
          {outputs.length > 0 && !busy && (
            <>
              <button type="button" className="btn btn-accent" onClick={downloadAll}>
                <Download size={18} aria-hidden="true" /> Download {outputs.length > 1 ? 'files' : 'file'}
              </button>
              <button type="button" className="btn btn-tone" onClick={() => update([])}>
                <RotateCcw size={16} aria-hidden="true" /> Start again
              </button>
            </>
          )}
        </div>
      </ToolShell>
    </>
  )
}

export default BrowserTool

/** Reads a File into bytes. */
export const bytesOf = async (file: File): Promise<Uint8Array> => new Uint8Array(await file.arrayBuffer())

/** A file name with its extension swapped, e.g. stem("a.pdf") + "_merged.pdf". */
export const stem = (name: string) => name.replace(/\.[^.]+$/, '')
