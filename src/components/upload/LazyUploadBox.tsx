import React, { lazy, Suspense, useCallback, useState } from 'react'
import type { SheetMode } from '../../services/api'
import { IdleFace, LayoutChoice, SafeNote } from './ConverterParts'

const UploadBoxWithProviders = lazy(() => import('./UploadBoxWithProviders'))

const FREE_NOTE = 'Free: up to 5 pages and 5 MB per file. Pro: up to 15 pages and 50 MB.'

// The converter's first paint. The live dropzone (and the auth/plan providers
// it needs) loads on the first hover, focus or tap; the card looks the same
// before and after, and the chosen layout carries over.
const LazyUploadBox = () => {
  const [ready, setReady] = useState(false)
  const [openOnLoad, setOpenOnLoad] = useState(false)
  const [sheetMode, setSheetMode] = useState<SheetMode>('multiple')
  const load = useCallback(() => setReady(true), [])

  const placeholder = (interactive: boolean) => (
    <div className="converter" data-ui>
      <div
        className="dropzone"
        onClick={interactive ? () => { setOpenOnLoad(true); load() } : undefined}
        onMouseEnter={interactive ? load : undefined}
        onTouchStart={interactive ? load : undefined}
        onDragEnter={interactive ? load : undefined}
      >
        <IdleFace
          limitNote={FREE_NOTE}
          onChoose={interactive ? (e) => { e.stopPropagation(); setOpenOnLoad(true); load() } : undefined}
          onFocusButton={interactive ? load : undefined}
        />
      </div>
      <div className="converter-foot">
        <LayoutChoice value={sheetMode} onChange={setSheetMode} />
        <SafeNote />
      </div>
    </div>
  )

  if (ready) {
    return (
      <Suspense fallback={placeholder(false)}>
        <UploadBoxWithProviders openOnMount={openOnLoad} sheetMode={sheetMode} onSheetMode={setSheetMode} />
      </Suspense>
    )
  }
  return placeholder(true)
}

export default LazyUploadBox
