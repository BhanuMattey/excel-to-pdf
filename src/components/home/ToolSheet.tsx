import React, { useRef } from 'react'
import ToolDirectory from '../shared/ToolDirectory'
import { freeTools, toolItems } from '../layout/toolItems'
import { useReveal } from './useReveal'

const COUNT_WORDS: Record<number, string> = { 5: 'Five', 16: 'Sixteen' }
const say = (n: number) => COUNT_WORDS[n] ?? String(n)

// Every tool in one ledger, with what runs in the browser and what runs on our servers side by side.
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
              {say(toolItems.length)} tools. {say(freeTools.length)} never leave your browser.
            </h2>
            <p className="t-body">
              The tools that read tables with OCR or convert Office files run on our servers and are free to try.
              The simple ones run on your own device, free for good.
            </p>
          </div>
        }
      />
    </section>
  )
}

export default ToolSheet
