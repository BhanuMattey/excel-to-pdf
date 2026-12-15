import React, { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, LogOut, Menu, UserRound, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import Brand from './Brand'
import { toolGroups, toolItems } from './toolItems'

interface SiteHeaderProps {
  signedIn: boolean
  onSignOut: () => void
  sticky?: boolean
}

const ease = [0.16, 1, 0.3, 1] as const

const ToolRows = ({ onPick, current }: { onPick: () => void; current: string }) => (
  <>
    <div className="tools-menu-groups">
      {toolGroups.map((group) => (
        <div className="tools-menu-group" key={group}>
          <p>{group}</p>
          {toolItems.filter((t) => t.group === group).map((tool) => (
            <Link
              key={tool.id}
              to={tool.path}
              onClick={onPick}
              className={`tool-row${current === tool.path ? ' is-current' : ''}`}
              aria-current={current === tool.path ? 'page' : undefined}
            >
              <strong>{tool.title}</strong>
              {tool.tier === 'free' && <span className="tier-tag">Free</span>}
            </Link>
          ))}
        </div>
      ))}
    </div>
    <p className="tools-menu-foot">
      <span className="tier-tag">Free</span> tools run in your browser with no limit. The rest are free to try and unlimited on Pro.{' '}
      <Link to="/tools" onClick={onPick} className="text-link">All tools</Link>{' '}
      <Link to="/pricing" onClick={onPick} className="text-link">See pricing</Link>
    </p>
  </>
)

const SiteHeader = ({ signedIn, onSignOut, sticky = false }: SiteHeaderProps) => {
  const [toolsOpen, setToolsOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const toolsRef = useRef<HTMLDivElement>(null)
  // A click that lands just after hover opened the menu must not close it again.
  const hoverOpenedAt = useRef(0)
  const openRef = useRef(false)
  openRef.current = toolsOpen
  const { pathname } = useLocation()

  useEffect(() => {
    if (!toolsOpen) return
    const onDoc = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setToolsOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setToolsOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [toolsOpen])


  const close = () => { setToolsOpen(false); setMenuOpen(false) }

  return (
    <header className={`site-header${sticky ? ' is-sticky' : ''}`}>
      <div className="site-header-inner">
        <Link to="/" aria-label="ExcelfromPDF home" className="wordmark" onClick={close}>
          <Brand size={60} />
        </Link>

        <nav className="site-header-links" aria-label="Main">
          <div
            ref={toolsRef}
            className="tools-anchor"
            onMouseEnter={() => {
              if (!openRef.current) hoverOpenedAt.current = Date.now()
              openRef.current = true
              setToolsOpen(true)
            }}
            onMouseLeave={() => setToolsOpen(false)}
          >
            <button
              type="button"
              className="nav-link"
              aria-expanded={toolsOpen}
              aria-controls="tools-menu"
              onClick={() => {
                if (Date.now() - hoverOpenedAt.current < 600) { setToolsOpen(true); return }
                setToolsOpen((o) => !o)
              }}
            >
              Tools <ChevronDown size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
            <AnimatePresence>
              {toolsOpen && (
                <motion.div
                  id="tools-menu"
                  className="tools-menu"
                  initial={{ opacity: 0, y: -8, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.99, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.35, ease }}
                  style={{ transformOrigin: 'top center' }}
                >
                  <ToolRows onPick={close} current={pathname} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <Link to="/pricing" className="nav-link">Pricing</Link>
          <Link to="/blog" className="nav-link" aria-current={pathname.startsWith('/blog') ? 'page' : undefined}>Blog</Link>
          {signedIn ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <UserRound aria-hidden="true" /> Account <ChevronDown aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-48">
                <DropdownMenuItem asChild><Link to="/dashboard">Dashboard</Link></DropdownMenuItem>
                <DropdownMenuItem asChild><Link to="/dashboard#profile">Plan and billing</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={onSignOut}>
                  <LogOut aria-hidden="true" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link to="/login" className="nav-link">Log in</Link>
              <motion.span whileTap={{ scale: 0.97 }} style={{ display: 'inline-flex' }}>
                <Link to="/signup" className="btn btn-accent btn-small">Sign up free</Link>
              </motion.span>
            </>
          )}
        </nav>

        <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Dialog.Trigger asChild>
            <button type="button" className="menu-toggle" aria-label="Open menu">
              <Menu size={22} aria-hidden="true" />
            </button>
          </Dialog.Trigger>
          {/* Radix Dialog: focus stays inside, Escape closes, the page behind does not scroll,
              and focus returns to the menu button. */}
          <Dialog.Portal>
            <Dialog.Content
              className="mobile-menu data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-top-2 data-closed:animate-out data-closed:fade-out-0"
              aria-describedby={undefined}
            >
              <Dialog.Title className="sr-only">Menu</Dialog.Title>
              <div className="mobile-menu-top">
                <Link to="/" aria-label="ExcelfromPDF home" className="wordmark" onClick={close}><Brand /></Link>
                <Dialog.Close asChild>
                  <button type="button" className="menu-toggle" aria-label="Close menu">
                    <X size={22} aria-hidden="true" />
                  </button>
                </Dialog.Close>
              </div>
              <nav aria-label="Mobile">
                <ToolRows onPick={close} current={pathname} />
                <div className="mobile-menu-links">
                  <Link to="/pricing" onClick={close}>Pricing</Link>
                  <Link to="/blog" onClick={close} aria-current={pathname.startsWith('/blog') ? 'page' : undefined}>Blog</Link>
                  {signedIn ? (
                    <>
                      <Link to="/dashboard" onClick={close}>Dashboard</Link>
                      <button type="button" onClick={() => { onSignOut(); close() }}>Log out</button>
                    </>
                  ) : (
                    <Link to="/login" onClick={close}>Log in</Link>
                  )}
                </div>
                {!signedIn && <Link to="/signup" className="btn btn-accent" onClick={close}>Sign up free</Link>}
              </nav>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </header>
  )
}

export default SiteHeader
