import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { toolGroups, toolItems } from '../layout/toolItems'
import { useReveal } from './useReveal'
import { loadGsap, prefersReducedMotion } from '../../lib/motion'

const ToolSheet = () => {
  const ref = useRef<HTMLElement>(null)
  const img = useRef<HTMLImageElement>(null)
  useReveal(ref)

  // The machine behind the sheet moves a little slower than the page.
  useEffect(() => {
    const el = img.current
    if (!el || prefersReducedMotion()) return
    let revert: (() => void) | undefined
    let cancelled = false
    loadGsap().then(({ gsap }) => {
      if (cancelled) return
      const ctx = gsap.context(() => {
        gsap.fromTo(el, { yPercent: -8 }, {
          yPercent: 8, ease: 'none',
          scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: true },
        })
      })
      revert = () => ctx.revert()
    })
    return () => { cancelled = true; revert?.() }
  }, [])

  return (
    <section ref={ref} id="tools" className="toolsheet" aria-labelledby="tools-title">
      <figure className="toolsheet-photo">
        <img ref={img} src="/images/comptometer.webp" width={1600} height={1021} loading="lazy" decoding="async"
          alt="Rows of brass and green keys on a Comptometer mechanical adding machine" />
        <figcaption>A Comptometer adding machine, the office calculator of 1900 to 1970. Ridai Museum of Modern Science, Tokyo.</figcaption>
      </figure>
      <div className="sheet-paper" data-reveal>
        <h2 id="tools-title" className="t-head">Seven tools, one desk.</h2>
        <p className="t-body t-muted">Each one works the same way: upload, convert, download.</p>
        {toolGroups.map((group) => (
          <div className="sheet-group" key={group}>
            <h3>{group}</h3>
            <ul className="sheet-items" data-reveal="rows">
              {toolItems.filter((t) => t.group === group).map((tool) => (
                <li key={tool.id}>
                  {tool.path === '/' ? (
                    <a href="#convert">
                      <strong>{tool.title}</strong>
                      <span className="fmt">{tool.formats}</span>
                      <span className="desc">{tool.description}</span>
                    </a>
                  ) : (
                    <Link to={tool.path}>
                      <strong>{tool.title}</strong>
                      <span className="fmt">{tool.formats}</span>
                      <span className="desc">{tool.description}</span>
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="sheet-hours">
          Free: up to 5 pages and 5 MB a file<br />
          Pro: up to 15 pages and 50 MB a file
        </p>
      </div>
    </section>
  )
}

export default ToolSheet
