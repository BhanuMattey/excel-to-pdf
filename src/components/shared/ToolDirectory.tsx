import React, { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { freeTools, proTools, toolGroups, toolItems, type ToolItem, type ToolTier } from '../layout/toolItems'

export type TierFilter = 'all' | ToolTier

export const TierTag = ({ tier }: { tier: ToolTier }) => (
  <span className={`tier-tag${tier === 'pro' ? ' is-pro' : ''}`}>{tier === 'free' ? 'Free' : 'Pro'}</span>
)

const FILTERS: [TierFilter, string, number][] = [
  ['all', 'All', toolItems.length],
  ['free', 'Free', freeTools.length],
  ['pro', 'Pro', proTools.length],
]

interface Props {
  /** Heading level of the group titles: h3 under a section h2, h2 on the tools page. */
  groupHeading?: 'h2' | 'h3'
  /** Filter to switch to once the page is interactive (prerendered pages always show all). */
  initialFilter?: TierFilter
  /** On the home page PDF to Excel is the converter above, so link to it in place. */
  homeAnchor?: boolean
  /** Shown above the key, e.g. the section heading on the home page. */
  intro?: React.ReactNode
}

/**
 * Every tool as a row in one ledger, grouped by what it does, with its tier
 * spelled out. The key beside it says what Free and Pro mean.
 */
const ToolDirectory = ({ groupHeading = 'h3', initialFilter = 'all', homeAnchor = false, intro }: Props) => {
  const [filter, setFilter] = useState<TierFilter>('all')
  const id = useId()
  const G = groupHeading

  useEffect(() => { setFilter(initialFilter) }, [initialFilter])

  const visible = (t: ToolItem) => filter === 'all' || t.tier === filter

  const row = (tool: ToolItem) => {
    const Icon = tool.icon
    const body = (
      <>
        <Icon size={18} className="tooldir-icon" aria-hidden="true" />
        <span className="tooldir-name">
          <strong>{tool.title}</strong>
          <span className="tooldir-desc">{tool.description}</span>
        </span>
        <span className="tooldir-fmt">{tool.formats}</span>
        <TierTag tier={tool.tier} />
        <ArrowRight size={16} className="tooldir-go" aria-hidden="true" />
      </>
    )
    return (
      <li key={tool.id}>
        {homeAnchor && tool.path === '/'
          ? <a href="#convert" className="tooldir-row">{body}</a>
          : <Link to={tool.path} className="tooldir-row">{body}</Link>}
      </li>
    )
  }

  return (
    <div className="tooldir">
      <div className="tooldir-side">
        {intro}
        <dl className="tooldir-key">
          <div>
            <dt><TierTag tier="free" /> In your browser</dt>
            <dd>Files never leave your device. No account, no daily limit, no watermark.</dd>
          </div>
          <div>
            <dt><TierTag tier="pro" /> On our servers</dt>
            <dd>OCR and table extraction. Three files a day free without an account; unlimited on Pro.</dd>
          </div>
        </dl>
        <div className="tooldir-filter">
          <span id={`${id}-label`}>Show</span>
          <div role="group" aria-labelledby={`${id}-label`} className="seg seg-small">
            {FILTERS.map(([value, label, count]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                {filter === value && <span className="seg-pill" />}
                <span>{label} <span className="tooldir-count">{count}</span></span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="tooldir-sheet" aria-live="polite">
        {toolGroups.map((group) => {
          const tools = toolItems.filter((t) => t.group === group && visible(t))
          if (!tools.length) return null
          const headingId = `${id}-${group.replace(/\W+/g, '-').toLowerCase()}`
          return (
            <section key={group} className="tooldir-group" aria-labelledby={headingId}>
              <G id={headingId} className="tooldir-group-title">
                {group} <span className="tooldir-count">{tools.length}</span>
              </G>
              <ul>{tools.map(row)}</ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}

export default ToolDirectory
