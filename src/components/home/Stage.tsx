import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { loadGsap, prefersReducedMotion } from '../../lib/motion'
import { COLS, ROWS, TOTAL, type StageView } from './stage/data'
import type { StageHandle } from './stage/scene'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const captionFor = (view: StageView): [string, string] => {
  if (view.kind === 'pdf') {
    if (view.rotation) return ['Statement.pdf', `Page turned ${view.rotation}°`]
    if (view.tilt) return ['Statement.pdf', `Scanned ${Math.abs(view.tilt)}° off level`]
    return ['Statement.pdf', 'Page 1 of 3']
  }
  if (view.kind === 'grid') return ['Statement.xlsx', view.sheets === 'single' ? 'One combined sheet' : 'One sheet per page']
  return ['Statement.xlsx', view.by === 'region' ? 'Split into 3 files by Region' : 'Split into 2 files by Status']
}

// Shown before WebGL arrives, and instead of it where there is none.
const Poster = () => (
  <div className="stage-poster" aria-hidden="true">
    <div className="frag-pdf" data-ui style={{ position: 'relative', left: 0, top: 0, width: 'min(78%, 440px)', transform: 'rotateX(16deg) rotateY(-10deg) rotateZ(-2deg)' }}>
      <p className="frag-title">Statement</p>
      <div className="frag-meta">Harbor Supplies Ltd. · November 2026</div>
      <table>
        <thead><tr>{COLS.map((c) => <th key={c.key} className={c.align === 'right' ? 'num' : undefined}>{c.label}</th>)}</tr></thead>
        <tbody>{ROWS.map((r) => <tr key={r[0]}>{r.map((v, i) => <td key={i} className={COLS[i].align === 'right' ? 'num' : undefined}>{v}</td>)}</tr>)}</tbody>
      </table>
      <div className="frag-total">Total {TOTAL}</div>
    </div>
  </div>
)

const Stage = ({ view }: { view: StageView }) => {
  const ref = useRef<HTMLDivElement>(null)
  const handle = useRef<StageHandle | null>(null)
  const viewRef = useRef(view)
  const [ready, setReady] = useState(false)
  viewRef.current = view

  useEffect(() => {
    const el = ref.current
    if (!el || !hasWebGL()) return
    let disposed = false
    let timer = 0

    const boot = async () => {
      const [{ gsap }, { createStage }] = await Promise.all([loadGsap(), import('./stage/scene')])
      if (disposed) return
      const reduced = prefersReducedMotion()
      // Begin on the printed page, then let the cells lift into the workbook.
      const h = await createStage(el, { gsap, reduced, initial: reduced ? viewRef.current : { kind: 'pdf', tilt: 0, rotation: 0 } })
      if (disposed) { h.dispose(); return }
      handle.current = h
      setReady(true)
      timer = window.setTimeout(() => handle.current?.setView(viewRef.current), reduced ? 0 : 900)
    }

    const w = window as Window & typeof globalThis
    const useIdle = typeof w.requestIdleCallback === 'function'
    const id = useIdle
      ? w.requestIdleCallback(() => { boot().catch(() => {}) }, { timeout: 1200 })
      : w.setTimeout(() => { boot().catch(() => {}) }, 300)

    return () => {
      disposed = true
      window.clearTimeout(timer)
      if (useIdle) w.cancelIdleCallback(id); else w.clearTimeout(id)
      handle.current?.dispose()
      handle.current = null
    }
  }, [])

  useEffect(() => {
    if (ready) handle.current?.setView(view)
  }, [view, ready])

  const [file, state] = captionFor(view)

  return (
    <aside ref={ref} className={`split-stage on-field${ready ? ' is-ready' : ''}`} aria-label="Preview: a PDF statement turning into a spreadsheet">
      <Poster />
      <div className="stage-caption">
        <strong>{file}</strong>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={state}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            {state}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="stage-bar">
        <span>Files deleted after 24 hours</span>
        <span>PDF in, XLSX out</span>
      </div>
    </aside>
  )
}

export default Stage
