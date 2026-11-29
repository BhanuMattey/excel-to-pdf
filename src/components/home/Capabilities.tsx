import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { loadGsap } from '../../lib/motion'
import type { SplitKey } from './stage/data'
import { useReveal } from './useReveal'

export type BlockId = 'hero' | 'sheets' | 'deskew' | 'rotate' | 'split'

export interface CapsState {
  sheets: 'multiple' | 'single'
  tilt: number
  rotation: number
  splitBy: SplitKey
}

interface Props {
  state: CapsState
  onChange: (patch: Partial<CapsState>) => void
  onActive: (id: BlockId) => void
}

const spring = { type: 'spring', stiffness: 520, damping: 40 } as const

function Seg<T extends string | number>({ label, value, options, onChange, id }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void; id: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className="seg">
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>
          {value === v && <motion.span layoutId={`${id}-pill`} className="seg-pill" transition={spring} />}
          <span>{text}</span>
        </button>
      ))}
    </div>
  )
}

const Capabilities = ({ state, onChange, onActive }: Props) => {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)

  // Each block takes over the stage while it holds the middle of the screen.
  useEffect(() => {
    const root = ref.current
    if (!root) return
    let kill: (() => void) | undefined
    let cancelled = false
    loadGsap().then(({ ScrollTrigger }) => {
      if (cancelled) return
      const triggers = Array.from(root.querySelectorAll<HTMLElement>('[data-block]')).map((el) =>
        ScrollTrigger.create({
          trigger: el,
          // One line across the middle of the screen: exactly one block holds it.
          start: 'top 50%',
          end: 'bottom 50%',
          onToggle: (self) => { if (self.isActive) onActive(el.dataset.block as BlockId) },
          onLeaveBack: (self) => {
            if (el.dataset.block === 'sheets' && !self.isActive) onActive('hero')
          },
        }),
      )
      kill = () => triggers.forEach((t) => t.kill())
    })
    return () => { cancelled = true; kill?.() }
  }, [onActive])

  return (
    <section ref={ref} className="caps read-pad" aria-labelledby="caps-title" id="how-it-works">
      <h2 id="caps-title" className="t-head" data-reveal>Your workbook, your way.</h2>

      <div className="cap" data-block="sheets">
        <h3 className="t-lead" data-reveal>One sheet per page, or every page on one sheet.</h3>
        <p className="t-body" data-reveal>
          A three-page statement can arrive as three tabs, or as one long table you can filter in a single pass.
          You choose before you upload.
        </p>
        <div className="cap-control" data-reveal>
          <Seg id="cap-sheets" label="Excel layout" value={state.sheets}
            options={[['multiple', 'Sheet per page'], ['single', 'One combined sheet']]}
            onChange={(v) => { onChange({ sheets: v }); onActive('sheets') }} />
        </div>
      </div>

      <div className="cap" data-block="deskew">
        <h3 className="t-lead" data-reveal>Crooked scans come out straight.</h3>
        <p className="t-body" data-reveal>
          A page fed into the scanner at an angle still reads as a table. Auto Deskew measures the tilt and turns
          the page back to level before anything is extracted.
        </p>
        <div className="cap-control" data-reveal>
          <div className="range">
            <label htmlFor="tilt">Tilt of the scan <output htmlFor="tilt">{state.tilt}°</output></label>
            <input id="tilt" type="range" min={-12} max={12} step={1} value={state.tilt}
              onChange={(e) => { onChange({ tilt: Number(e.target.value) }); onActive('deskew') }} />
          </div>
          <motion.button type="button" className="btn btn-ink btn-small" whileTap={{ scale: 0.97 }}
            onClick={() => { onChange({ tilt: 0 }); onActive('deskew') }} disabled={state.tilt === 0}>
            Straighten
          </motion.button>
        </div>
        <Link to="/auto-deskew" className="cap-link text-link">Open Auto Deskew</Link>
      </div>

      <div className="cap" data-block="rotate">
        <h3 className="t-lead" data-reveal>Sideways pages turn upright.</h3>
        <p className="t-body" data-reveal>
          Landscape tables saved on their side, or a page scanned upside down: Auto Correct reads the text
          direction and rotates each page the right way up.
        </p>
        <div className="cap-control" data-reveal>
          <Seg id="cap-rotate" label="How the page lies" value={state.rotation}
            options={[[90, 'On its side'], [180, 'Upside down'], [0, 'Upright']]}
            onChange={(v) => { onChange({ rotation: v }); onActive('rotate') }} />
        </div>
        <Link to="/auto-correct" className="cap-link text-link">Open Auto Correct</Link>
      </div>

      <div className="cap" data-block="split">
        <h3 className="t-lead" data-reveal>One workbook, split into many.</h3>
        <p className="t-body" data-reveal>
          Pick a column and Split Excel makes one file for each value in it: a file per region for the area
          managers, or the unpaid lines on their own.
        </p>
        <div className="cap-control" data-reveal>
          <Seg id="cap-split" label="Split by column" value={state.splitBy}
            options={[['region', 'By Region'], ['status', 'By Status']]}
            onChange={(v) => { onChange({ splitBy: v }); onActive('split') }} />
        </div>
        <Link to="/split-excel" className="cap-link text-link">Open Split Excel</Link>
      </div>
    </section>
  )
}

export default Capabilities
