import React, { forwardRef, useEffect, useRef } from 'react'
import LazyUploadBox from '../upload/LazyUploadBox'
import gsap from 'gsap'
import { prefersReducedMotion } from '../../lib/motion'

const Hero = forwardRef<HTMLElement>((_, outerRef) => {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } })
      tl.set('.hero-reveal', { opacity: 1 })
        .fromTo('.t-eyebrow', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7 }, 0)
        .fromTo('.h1-line > span', { yPercent: 110 }, { yPercent: 0, duration: 1, stagger: 0.09 }, 0)
        .fromTo('.hero-sub', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.85 }, 0.25)
        .fromTo('.hero-convert', { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 0.9 }, 0.35)
    }, root)
    return () => ctx.revert()
  }, [])

  const setRefs = (node: HTMLElement | null) => {
    ref.current = node
    if (typeof outerRef === 'function') outerRef(node)
    else if (outerRef) outerRef.current = node
  }

  return (
    <section id="convert" ref={setRefs} className="hero read-pad" aria-labelledby="hero-title">
      <p className="t-eyebrow hero-reveal">Free to try, no signup needed</p>
      <h1 id="hero-title" className="t-display hero-reveal">
        <span className="h1-line"><span>PDF tables,</span></span>
        <span className="h1-line"><span>back in Excel.</span></span>
      </h1>
      <p className="hero-sub hero-reveal">
        Drop a bank statement, invoice or scanned report and download a workbook you can sort, filter and sum.
      </p>
      <div className="hero-convert hero-reveal" id="upload-workspace">
        <LazyUploadBox />
      </div>
    </section>
  )
})

Hero.displayName = 'Hero'

export default Hero
