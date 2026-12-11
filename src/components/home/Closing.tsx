import React, { useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { useReveal } from './useReveal'

const Closing = () => {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)

  return (
    <section ref={ref} className="closing on-field" aria-labelledby="closing-title">
      <div data-reveal>
        <h2 id="closing-title" className="t-head">Stop retyping tables.</h2>
        <p>Your next statement or invoice can be a workbook in under a minute: three files free, no account needed. Merging, splitting and CSV files are free for good.</p>
      </div>
      <div className="closing-actions" data-reveal>
        <a href="#convert" className="btn btn-lime">Convert a PDF <ArrowUp size={16} aria-hidden="true" /></a>
        <Link to="/tools" className="closing-link">See every tool</Link>
        <Link to="/pricing" className="closing-link">Compare plans</Link>
      </div>
    </section>
  )
}

export default Closing
