import { RefObject, useEffect } from 'react'
import { loadGsap, prefersReducedMotion } from '../../lib/motion'

// Section entrances. Children marked data-reveal arrive in DOM order once the
// section's top passes 82% of the viewport. The manner follows the content:
//   rise  - heading and text lift 28px with opacity
//   rows  - each direct child of the element arrives in turn
//   plate - a picture opens from a mask and settles from a slight scale
//   count - a figure counts up from zero (text content must be a number)
// Sections already on screen when the script arrives are left alone, so
// nothing visible ever blinks out.
export function useReveal(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current
    if (!root || prefersReducedMotion()) return
    let cancelled = false
    let revert: (() => void) | undefined

    loadGsap().then(({ gsap }) => {
      if (cancelled || !root.isConnected) return
      if (root.getBoundingClientRect().top < window.innerHeight * 0.9) return
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({

          scrollTrigger: { trigger: root, start: 'top 92%', once: true },
          defaults: { ease: 'expo.out' },
        })
        const items = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'))
        items.forEach((el, i) => {
          const kind = el.dataset.reveal || 'rise'
          const at = i * 0.08
          if (kind === 'rows') {
            tl.from(Array.from(el.children), { y: 18, opacity: 0, duration: 0.6, stagger: 0.04 }, at)
          } else if (kind === 'plate') {
            tl.fromTo(el, { clipPath: 'inset(12% 12% 12% 12% round 20px)', scale: 1.06 },
              { clipPath: 'inset(0% 0% 0% 0% round 0px)', scale: 1, duration: 1.4, ease: 'expo.inOut', clearProps: 'clipPath,transform' }, at)
          } else if (kind === 'count') {
            const target = Number((el.textContent || '').replace(/[^\d.]/g, ''))
            if (!Number.isFinite(target)) return
            const prefix = (el.textContent || '').match(/^[^\d]*/)?.[0] ?? ''
            const counter = { v: 0 }
            tl.to(counter, {
              v: target, duration: 1.4, ease: 'power3.out',
              onUpdate: () => { el.textContent = prefix + Math.round(counter.v).toLocaleString('en-IN') },
            }, at)
          } else {
            tl.from(el, { y: 24, opacity: 0, duration: 0.8 }, at)
          }
        })
      }, root)
      revert = () => ctx.revert()
    })

    return () => { cancelled = true; revert?.() }
  }, [ref])
}
