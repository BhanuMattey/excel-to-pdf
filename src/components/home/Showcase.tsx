import React, { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useReveal } from './useReveal'
import { toolItems } from '../layout/toolItems'

// Three sample documents and the workbooks they become. Figures add up.
const SAMPLES = {
  invoice: {
    tab: 'Invoice',
    pdf: {
      title: 'Invoice INV-2041',
      meta: 'Forma Design Studio · due 30 Nov 2026',
      head: ['Description', 'Qty', 'Unit', 'Amount'],
      num: [false, true, true, true],
      rows: [
        ['Shelf brackets', '40', '18.50', '740.00'],
        ['Oak boards, 2 m', '12', '42.00', '504.00'],
        ['Wood screws, box', '25', '6.40', '160.00'],
        ['Delivery', '1', '85.00', '85.00'],
      ],
      total: 'Total due 1,786.80',
    },
    sheet: {
      rows: [
        ['Description', 'Qty', 'Unit', 'Amount'],
        ['Shelf brackets', '40', '18.50', '740.00'],
        ['Oak boards, 2 m', '12', '42.00', '504.00'],
        ['Wood screws, box', '25', '6.40', '160.00'],
        ['Delivery', '1', '85.00', '85.00'],
        ['Subtotal', '', '', '1,489.00'],
      ],
      num: [false, true, true, true],
      selected: [5, 3] as [number, number],
      formula: '=SUM(D2:D5)',
      tab: 'INV-2041',
    },
  },
  bank: {
    tab: 'Bank statement',
    pdf: {
      title: 'Current account',
      meta: 'Statement 1–30 Nov 2026 · Sort code 20-44-61',
      head: ['Date', 'Details', 'Out', 'In', 'Balance'],
      num: [false, false, true, true, true],
      rows: [
        ['01 Nov', 'Opening balance', '', '', '3,240.00'],
        ['03 Nov', 'Card, office supplies', '86.40', '', '3,153.60'],
        ['07 Nov', 'Transfer, Harbor', '', '1,200.00', '4,353.60'],
        ['12 Nov', 'Direct debit, insurance', '145.00', '', '4,208.60'],
        ['18 Nov', 'Card, fuel', '62.75', '', '4,145.85'],
        ['25 Nov', 'Salary', '', '2,480.00', '6,625.85'],
      ],
      total: 'Closing balance 6,625.85',
    },
    sheet: {
      rows: [
        ['Date', 'Details', 'Out', 'In', 'Balance'],
        ['01 Nov', 'Opening balance', '', '', '3,240.00'],
        ['03 Nov', 'Card, office supplies', '86.40', '', '3,153.60'],
        ['07 Nov', 'Transfer, Harbor', '', '1,200.00', '4,353.60'],
        ['12 Nov', 'Direct debit, insurance', '145.00', '', '4,208.60'],
        ['18 Nov', 'Card, fuel', '62.75', '', '4,145.85'],
        ['25 Nov', 'Salary', '', '2,480.00', '6,625.85'],
      ],
      num: [false, false, true, true, true],
      selected: [6, 4] as [number, number],
      formula: '=E6-C7+D7',
      tab: 'November',
    },
  },
  stock: {
    tab: 'Stock list',
    pdf: {
      title: 'Stock count',
      meta: 'Warehouse B · counted 28 Nov 2026',
      head: ['SKU', 'Item', 'On hand', 'Reorder at'],
      num: [false, false, true, true],
      rows: [
        ['SH-104', 'Oak shelving', '14', '10'],
        ['PT-220', 'Packing tape', '36', '60'],
        ['BR-330', 'Steel brackets', '180', '150'],
        ['GL-415', 'Safety gloves', '22', '40'],
        ['BX-500', 'Corrugated boxes', '410', '300'],
      ],
      total: '5 lines counted',
    },
    sheet: {
      rows: [
        ['SKU', 'Item', 'On hand', 'Reorder at', 'Order?'],
        ['SH-104', 'Oak shelving', '14', '10', 'No'],
        ['PT-220', 'Packing tape', '36', '60', 'Yes'],
        ['BR-330', 'Steel brackets', '180', '150', 'No'],
        ['GL-415', 'Safety gloves', '22', '40', 'Yes'],
        ['BX-500', 'Corrugated boxes', '410', '300', 'No'],
      ],
      num: [false, false, true, true, false],
      selected: [2, 4] as [number, number],
      formula: '=IF(C3<D3,"Yes","No")',
      tab: 'Warehouse B',
    },
  },
} as const

type SampleKey = keyof typeof SAMPLES
const ease = [0.16, 1, 0.3, 1] as const

const Plate = ({ k }: { k: SampleKey }) => {
  const s = SAMPLES[k]
  const [sr, sc] = s.sheet.selected
  const letters = s.sheet.rows[0].map((_, i) => String.fromCharCode(65 + i))
  const cell = `${letters[sc]}${sr + 1}`
  return (
    <motion.div key={k} style={{ position: 'absolute', inset: 0 }} initial="hide" animate="show" exit="leave">
      <motion.div
        className="frag-pdf"
        data-ui
        variants={{ hide: { opacity: 0, y: -24, rotate: -5 }, show: { opacity: 1, y: 0, rotate: -2.2, transition: { duration: 0.8, ease } }, leave: { opacity: 0, y: -16, transition: { duration: 0.2 } } }}
      >
        <p className="frag-title">{s.pdf.title}</p>
        <div className="frag-meta">{s.pdf.meta}</div>
        <table>
          <thead><tr>{s.pdf.head.map((h, i) => <th key={h} className={s.pdf.num[i] ? 'num' : undefined}>{h}</th>)}</tr></thead>
          <tbody>
            {s.pdf.rows.map((r, ri) => (
              <tr key={ri}>{r.map((v, i) => <td key={i} className={s.pdf.num[i] ? 'num' : undefined}>{v}</td>)}</tr>
            ))}
          </tbody>
        </table>
        <div className="frag-total">{s.pdf.total}</div>
      </motion.div>

      <motion.div
        className="frag-sheet"
        data-ui
        variants={{ hide: { opacity: 0, y: 40 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease, delay: 0.15 } }, leave: { opacity: 0, y: 20, transition: { duration: 0.2 } } }}
      >
        <div className="fx"><span>{cell}</span><span><em>fx</em>{s.sheet.formula}</span></div>
        <table>
          <thead><tr><th aria-hidden="true" />{letters.map((l) => <th key={l} scope="col">{l}</th>)}</tr></thead>
          <motion.tbody variants={{ show: { transition: { staggerChildren: 0.06, delayChildren: 0.35 } } }}>
            {s.sheet.rows.map((r, ri) => (
              <motion.tr
                key={ri}
                className={ri === 0 ? 'is-head' : undefined}
                variants={{ hide: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0, transition: { duration: 0.5, ease } } }}
              >
                <th scope="row">{ri + 1}</th>
                {r.map((v, ci) => (
                  <td key={ci} className={[s.sheet.num[ci] && ri > 0 ? 'num' : '', ri === sr && ci === sc ? 'is-selected' : ''].join(' ').trim() || undefined}>{v}</td>
                ))}
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
        <div className="tabs"><span>{s.sheet.tab}</span><span>Sheet 2</span></div>
      </motion.div>
    </motion.div>
  )
}

const Showcase = () => {
  const ref = useRef<HTMLElement>(null)
  const [k, setK] = useState<SampleKey>('invoice')
  useReveal(ref)
  const keys = Object.keys(SAMPLES) as SampleKey[]

  const onKey = (e: React.KeyboardEvent) => {
    const i = keys.indexOf(k)
    if (e.key === 'ArrowRight') { e.preventDefault(); setK(keys[(i + 1) % keys.length]) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setK(keys[(i - 1 + keys.length) % keys.length]) }
  }

  return (
    <section ref={ref} className="showcase" aria-labelledby="showcase-title">
      <div className="showcase-plate-wrap">
        <div className="plate on-field" data-reveal="plate" id="showcase-panel" role="tabpanel" aria-label={`${SAMPLES[k].tab}: the PDF and the workbook it becomes`}>
          <AnimatePresence mode="wait" initial={false}>
            <Plate k={k} />
          </AnimatePresence>
        </div>
      </div>
      <div className="showcase-copy">
        <div className="showcase-tabs" role="tablist" aria-label="Sample documents" onKeyDown={onKey} data-reveal>
          {keys.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={k === key}
              aria-controls="showcase-panel"
              tabIndex={k === key ? 0 : -1}
              onClick={() => setK(key)}
            >
              {SAMPLES[key].tab}
            </button>
          ))}
        </div>
        <div className="showcase-text">
          <h2 id="showcase-title" className="t-head" data-reveal>Rows stay rows.</h2>
          <p className="t-body" data-reveal>
            Headers stay on top, merged cells stay merged, and amounts arrive as numbers. Sum them, sort them,
            build a formula on them: nothing to retype.
          </p>
        </div>
        <div className="showcase-actions" data-reveal>
          <a href="#convert" className="action-cell is-ink">Convert a PDF <ArrowRight size={18} aria-hidden="true" /></a>
          <a href="#tools" className="action-cell is-tone">All {toolItems.length} tools <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  )
}

export default Showcase
