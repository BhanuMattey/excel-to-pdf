// GSAP is loaded on demand so it never sits in the critical bundle or runs
// during prerender. Every caller goes through loadGsap().
import type { gsap as GsapType } from 'gsap'
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger'

export type Gsap = typeof GsapType
export type ScrollTriggerStatic = typeof ScrollTriggerType

let pending: Promise<{ gsap: Gsap; ScrollTrigger: ScrollTriggerStatic }> | null = null

export function loadGsap() {
  if (!pending) {
    pending = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, st]) => {
      const gsap = g.gsap || g.default
      gsap.registerPlugin(st.ScrollTrigger)
      // Content that loads late (the converter, fonts, pictures) changes the page
      // height; trigger positions are measured once, so re-measure when it does.
      if (typeof ResizeObserver !== 'undefined') {
        let timer = 0
        let lastHeight = document.body.scrollHeight
        new ResizeObserver(() => {
          const h = document.body.scrollHeight
          if (Math.abs(h - lastHeight) < 2) return
          lastHeight = h
          window.clearTimeout(timer)
          timer = window.setTimeout(() => st.ScrollTrigger.refresh(), 150)
        }).observe(document.body)
      }
      return { gsap, ScrollTrigger: st.ScrollTrigger }
    })
  }
  return pending
}

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Expo-out, the curve used for reveals across the site.
export const EASE_OUT = [0.16, 1, 0.3, 1] as const
