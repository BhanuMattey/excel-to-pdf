import React, { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Navbar, Footer } from '../layout'
import { toolItems } from '../layout/toolItems'
import { loadGsap, prefersReducedMotion } from '../../lib/motion'
import { toolGuides } from '../../content/toolGuides'
import ToolGuideSection from './ToolGuideSection'

interface ToolShellProps {
  title: string
  description: string
  facts: [string, string][]
  footLeft?: string
  footRight?: string
  /** Free tools run in the browser; Pro tools use the conversion servers. */
  tier?: 'free' | 'pro'
  children: React.ReactNode
}

const ease = [0.16, 1, 0.3, 1] as const

// The frame every tool page shares: what the tool does on the left, the
// workspace in a white card on the right, the other tools below.
const TIER_LABEL = { free: 'Free tool, no signup', pro: 'Pro tool, free to try' } as const

const ToolShell = ({ title, description, facts, footLeft = 'Files deleted after 24 hours', footRight, tier = 'pro', children }: ToolShellProps) => {
  const { pathname } = useLocation()
  const others = toolItems.filter((t) => t.path !== pathname)
  const guide = toolGuides[pathname]
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list || prefersReducedMotion()) return
    let revert: (() => void) | undefined
    let cancelled = false
    loadGsap().then(({ gsap }) => {
      if (cancelled || list.getBoundingClientRect().top < window.innerHeight) return
      const ctx = gsap.context(() => {
        gsap.from(list.children, {
          y: 20, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.05,
          scrollTrigger: { trigger: list, start: 'top 88%', once: true },
        })
      }, list)
      revert = () => ctx.revert()
    })
    return () => { cancelled = true; revert?.() }
  }, [pathname])

  return (
    <div className="tool-page">
      <Navbar />
      <main className="tool-main">
        <div className="tool-layout">
          <motion.section
            className="tool-intro"
            aria-labelledby="tool-title"
            initial="hide"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.08 } } }}
          >
            <motion.h1 id="tool-title" className="t-head" variants={{ hide: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.9, ease } } }}>
              {title}
            </motion.h1>
            <motion.p className="tool-desc" variants={{ hide: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } } }}>
              {description}
            </motion.p>
            <motion.p className="tool-tier" variants={{ hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } } }}>
              <span className={`tier-tag${tier === 'pro' ? ' is-pro' : ''}`}>{tier === 'free' ? 'Free' : 'Pro'}</span> {TIER_LABEL[tier]}
            </motion.p>
            <motion.ul className="tool-facts" variants={{ hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.8, ease } } }}>
              {facts.map(([k, v]) => (
                <li key={k}><span>{k}</span><span>{v}</span></li>
              ))}
            </motion.ul>
          </motion.section>

          <motion.section
            className="tool-work"
            aria-label="Workspace"
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease, delay: 0.12 }}
          >
            <div className="tool-work-panel">{children}</div>
            <div className="tool-work-foot">
              <span>{footLeft}</span>
              {footRight && <span>{footRight}</span>}
            </div>
          </motion.section>
        </div>

        {guide && <ToolGuideSection guide={guide} />}

        <section className="other-tools" aria-labelledby="other-tools-title">
          <h2 id="other-tools-title" className="t-title">Other tools</h2>
          <ul ref={listRef} className="sheet-items" style={{ maxWidth: 'none' }}>
            {others.map((tool) => (
              <li key={tool.id}>
                <Link to={tool.path}>
                  <strong>{tool.title}</strong>
                  <span className="fmt">{tool.formats}</span>
                  <span className="desc">{tool.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default ToolShell
