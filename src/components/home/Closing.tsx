import React, { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUp } from 'lucide-react'
import { useReveal } from './useReveal'
import { loadGsap, prefersReducedMotion } from '../../lib/motion'

const Closing = () => {
  const ref = useRef<HTMLElement>(null)
  const img = useRef<HTMLImageElement>(null)
  useReveal(ref)

  // The photograph drifts slowly against the scroll: the page's moving picture.
  useEffect(() => {
    const el = img.current
    if (!el || prefersReducedMotion()) return
    let revert: (() => void) | undefined
    let cancelled = false
    loadGsap().then(({ gsap }) => {
      if (cancelled) return
      const ctx = gsap.context(() => {
        gsap.fromTo(el, { scale: 1.16, yPercent: -6 }, {
          scale: 1.02, yPercent: 4, ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
        })
      })
      revert = () => ctx.revert()
    })
    return () => { cancelled = true; revert?.() }
  }, [])

  return (
    <section ref={ref} className="closing" aria-labelledby="closing-title">
      <div className="closing-copy">
        <h2 id="closing-title" className="sr-only-text">Start converting</h2>
        <p data-reveal>A century ago, tables like these were typed out again by hand. Yours can be a workbook in under a minute.</p>
        <div className="closing-actions" data-reveal>
          <a href="#convert" className="btn btn-accent btn-small">Convert a PDF <ArrowUp size={16} aria-hidden="true" /></a>
          <Link to="/pricing" className="text-link">Compare plans</Link>
        </div>
      </div>
      <figure className="closing-figure">
        <div className="closing-frame" data-reveal="plate">
          <img ref={img} src="/images/typists-1915.webp" width={1000} height={723} loading="lazy" decoding="async"
            alt="A row of women at typewriters copying figures in an office, around 1915" />
        </div>
        <figcaption>Typists, about 1915. Photograph by Lewis W. Hine.</figcaption>
      </figure>
    </section>
  )
}

export default Closing
