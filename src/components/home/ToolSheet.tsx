import React, { useRef } from 'react'
import ToolDirectory from '../shared/ToolDirectory'
import { freeTools, toolItems } from '../layout/toolItems'
import { useReveal } from './useReveal'

// Every tool as a row in one worksheet, with what runs in the browser and what runs on our servers.
const ToolSheet = () => {
  const ref = useRef<HTMLElement>(null)
  useReveal(ref)

  return (
    <section ref={ref} id="tools" className="tools-section" aria-labelledby="tools-title">
      <ToolDirectory
        homeAnchor
        intro={
          <div data-reveal>
            <h2 id="tools-title" className="t-head">
              Every tool, one sheet.
            </h2>
            <p className="t-body">
              {toolItems.length} tools for PDFs and spreadsheets. {freeTools.length} run in your browser and are free for good;
              the {toolItems.length - freeTools.length} that read tables with OCR or convert Office files run on our servers.
            </p>
          </div>
        }
      />
    </section>
  )
}

export default ToolSheet
