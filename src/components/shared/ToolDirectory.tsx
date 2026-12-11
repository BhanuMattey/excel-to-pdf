import React, { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { freeTools, proTools, toolGroups, toolItems, type ToolItem, type ToolTier } from '../layout/toolItems'

export type TierFilter = 'all' | ToolTier

export const TierTag = ({ tier }: { tier: ToolTier }) => (
  <span className={`tier-tag${tier === 'pro' ? ' is-pro' : ''}`}>{tier === 'free' ? 'Free' : 'Pro'}</span>
)

const TABS: [TierFilter, string, number][] = [
  ['all', 'All tools', toolItems.length],
  ['free', 'Free', freeTools.length],
  ['pro', 'Pro', proTools.length],
]

/** What the visitor has in hand, matched against the first extension in a tool's formats. */
const INPUTS = [
  ['any', 'Any file', ''],
  ['pdf', 'PDF', '.pdf'],
  ['image', 'Image', '.jpg'],
  ['csv', 'CSV', '.csv'],
  ['excel', 'Excel', '.xlsx'],
  ['word', 'Word', '.docx'],
] as const
type InputFilter = typeof INPUTS[number][0]

const inputOf = (tool: ToolItem) => tool.formats.split(' ')[0]
const RUNS: Record<ToolTier, string> = { free: 'Your browser', pro: 'Our servers' }

interface Props {
  /** Tab to switch to once the page is interactive (prerendered pages always show all). */
  initialFilter?: TierFilter
  /** On the home page PDF to Excel is the converter above, so link to it in place. */
  homeAnchor?: boolean
  /** The section heading and any lead-in, set above the sheet on the left. */
  intro?: React.ReactNode
}

/**
 * Every tool as a row in one worksheet: what it does, what goes in and comes
 * out, where it runs and what it costs. Tabs switch between all, free and Pro
 * tools; the file chips narrow the sheet to what the visitor has in hand, and
 * the formula bar spells out the filter in force.
 */
const ToolDirectory = ({ initialFilter = 'all', homeAnchor = false, intro }: Props) => {
  const [tier, setTier] = useState<TierFilter>('all')
  const [input, setInput] = useState<InputFilter>('any')
  const id = useId()

  useEffect(() => { setTier(initialFilter) }, [initialFilter])

  const [, inputLabel, ext] = INPUTS.find(([value]) => value === input)!
  const visible = (t: ToolItem) => (tier === 'all' || t.tier === tier) && (!ext || inputOf(t) === ext)
  const shown = toolItems.filter(visible)

  const conditions = [
    tier !== 'all' && `Price="${tier === 'free' ? 'Free' : 'Pro'}"`,
    ext && `Input="${inputLabel}"`,
  ].filter(Boolean)
  const formula = conditions.length ? `=FILTER(Tools, ${conditions.join(', ')})` : '=Tools'

  const link = (tool: ToolItem) => homeAnchor && tool.path === '/'
    ? <a href="#convert" className="sheet-link">{tool.title}</a>
    : <Link to={tool.path} className="sheet-link">{tool.title}</Link>

  let rowNo = 1

  return (
    <div className="workbook">
      <div className="workbook-head">
        <div className="workbook-intro">{intro}</div>
        <dl className="workbook-key">
          <div>
            <dt><TierTag tier="free" /> Runs in your browser</dt>
            <dd>Your files never leave your device. No account, no daily limit, no watermark.</dd>
          </div>
          <div>
            <dt><TierTag tier="pro" /> Runs on our servers</dt>
            <dd>OCR and table extraction. Three files a day free without an account, unlimited on Pro.</dd>
          </div>
        </dl>
      </div>

      <div className="workbook-inputs">
        <span id={`${id}-in`}>Your file</span>
        <div role="group" aria-labelledby={`${id}-in`} className="chips">
          {INPUTS.map(([value, label]) => (
            <button key={value} type="button" className="chip" aria-pressed={input === value} onClick={() => setInput(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="sheet">
        <div role="group" aria-label="Show tools" className="sheet-tabs" data-ui>
          {TABS.map(([value, label, count]) => (
            <button key={value} type="button" className="sheet-tab" aria-pressed={tier === value} onClick={() => setTier(value)}>
              {label} <span className="tabular">{count}</span>
            </button>
          ))}
        </div>

        <div className="sheet-formula" aria-live="polite" data-ui>
          <span className="sheet-fx" aria-hidden="true">fx</span>
          <span className="sheet-formula-text">{formula}</span>
          <span className="sheet-result tabular">{shown.length} {shown.length === 1 ? 'tool' : 'tools'}</span>
        </div>

        <table className="sheet-grid">
          <caption className="sr-only-text">ExcelFromPDF tools, with what each takes and makes, where it runs and its price</caption>
          <thead>
            <tr>
              <td className="sheet-corner" aria-hidden="true" />
              <th scope="col" className="col-tool">Tool</th>
              <th scope="col">What it does</th>
              <th scope="col" className="col-fmt">In and out</th>
              <th scope="col" className="col-runs">Runs in</th>
              <th scope="col" className="col-price">Price</th>
            </tr>
          </thead>
          {toolGroups.map((group) => {
            const tools = toolItems.filter((t) => t.group === group && visible(t))
            if (!tools.length) return null
            return (
              <tbody key={group}>
                <tr className="sheet-group">
                  <td className="sheet-rownum tabular" aria-hidden="true">{rowNo++}</td>
                  <th scope="rowgroup" colSpan={5}>{group} <span className="tabular">{tools.length}</span></th>
                </tr>
                {tools.map((tool) => {
                  const Icon = tool.icon
                  return (
                    <tr key={tool.id} className="sheet-row">
                      <td className="sheet-rownum tabular" aria-hidden="true">{rowNo++}</td>
                      <th scope="row" className="sheet-name">
                        <Icon size={18} aria-hidden="true" />
                        {link(tool)}
                      </th>
                      <td className="sheet-desc">{tool.description}</td>
                      <td className="sheet-fmt tabular">{tool.formats}</td>
                      <td className="sheet-runs">{RUNS[tool.tier]}</td>
                      <td className="sheet-price">
                        <TierTag tier={tool.tier} />
                        <ArrowRight size={16} className="sheet-go" aria-hidden="true" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            )
          })}
        </table>

        {shown.length === 0 && (
          <p className="sheet-empty">
            No {tier === 'free' ? 'free' : 'Pro'} tool takes {inputLabel} files.{' '}
            <button type="button" className="text-link" onClick={() => setTier('all')}>Show every tier</button>
          </p>
        )}
      </div>
    </div>
  )
}

export default ToolDirectory
