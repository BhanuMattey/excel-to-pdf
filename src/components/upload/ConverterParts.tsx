import React from 'react'
import { FileUp, LockKeyhole } from 'lucide-react'
import type { SheetMode } from '../../services/api'

// Pieces shared by the converter's first paint (LazyUploadBox) and the live
// converter (UploadBox), so the card looks identical before and after it loads.

export const IdleFace = ({ onChoose, limitNote, onFocusButton }: {
  onChoose?: (e: React.MouseEvent) => void
  limitNote: string
  onFocusButton?: () => void
}) => (
  <>
    <span className="dropzone-icon" aria-hidden="true"><FileUp size={26} strokeWidth={1.8} /></span>
    <p className="dropzone-title">Drag and drop your PDFs here</p>
    <p className="dropzone-note">or choose them from your computer</p>
    <button type="button" className="btn btn-accent dropzone-btn" onClick={onChoose} onFocus={onFocusButton}>
      Choose PDFs
    </button>
    <p className="dropzone-limit">{limitNote}</p>
  </>
)

export const LayoutChoice = ({ value, onChange, disabled = false, name = 'sheet-mode' }: {
  value: SheetMode
  onChange: (m: SheetMode) => void
  disabled?: boolean
  name?: string
}) => (
  <fieldset className="layout-choice" disabled={disabled} onClick={(e) => e.stopPropagation()}>
    <legend>Excel layout</legend>
    <div className="layout-options">
    <label>
      <input type="radio" name={name} value="multiple" checked={value === 'multiple'} onChange={() => onChange('multiple')} />
      <span>One sheet per page</span>
    </label>
    <label>
      <input type="radio" name={name} value="single" checked={value === 'single'} onChange={() => onChange('single')} />
      <span>All pages on one sheet</span>
    </label>
    </div>
  </fieldset>
)

export const SafeNote = () => (
  <span className="converter-safe"><LockKeyhole size={15} aria-hidden="true" /> Files are deleted after 24 hours</span>
)
