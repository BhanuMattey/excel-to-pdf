import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { toolItems } from '../layout/toolItems'
import { useReveal } from './useReveal'

// Every tool as a card; the group it belongs to sits above its name.
const ToolSheet = () => {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)

  return (
    <section ref={ref} id="tools" className="toolgrid" aria-labelledby="tools-title">
      <div className="section-head" data-reveal>
        <h2 id="tools-title" className="t-head">Seven tools, one workflow.</h2>
        <p className="t-body t-muted">Each one works the same way: upload, convert, download. Free files go up to 5 pages and 5 MB; Pro takes 15 pages and 50 MB.</p>
      </div>
      <ul className="sheet-items toolgrid-list" data-reveal="rows">
        {toolItems.map((tool) => {
          const body = (
            <>
              <span className="group">{tool.group}</span>
              <strong>{tool.title}</strong>
              <span className="fmt">{tool.formats}</span>
              <span className="desc">{tool.description}</span>
              <ArrowRight size={16} className="go" aria-hidden="true" />
            </>
          )
          return (
            <li key={tool.id}>
              {tool.path === '/' ? <a href="#convert">{body}</a> : <Link to={tool.path}>{body}</Link>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default ToolSheet
