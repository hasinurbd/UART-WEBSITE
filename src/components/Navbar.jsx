import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { siteContent } from '../data/siteContent'
import { EASE } from '../lib/motion'
import { toggleTheme, useTheme } from '../lib/theme'
import { SmartLink, useUI } from '../lib/ui'
import { Emblem } from './Brand'
import { ArrowRight, Chevron, Close, Moon, Search, Sun } from './Icons'
import MegaMenu from './MegaMenu'
import Media from './Media'

const { nav, brand } = siteContent
const iconButton = 'grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-ink/6'

export default function Navbar() {
  const [open, setOpen] = useState(null) // index of the open mega-menu
  const [mobile, setMobile] = useState(false)
  const { open: openDialog } = useUI()
  const { pathname } = useLocation()
  const dark = useTheme() === 'dark'
  const root = useRef(null)
  const timer = useRef()

  const show = (i) => { clearTimeout(timer.current); setOpen(i) }
  const hide = (wait = 180) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(null), wait) }
  const closeAll = () => { clearTimeout(timer.current); setOpen(null); setMobile(false) }

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (root.current?.querySelector('[data-panel]')?.contains(document.activeElement)) root.current.querySelector('[aria-expanded="true"]')?.focus()
      closeAll()
    }
    const onDown = (e) => !root.current?.contains(e.target) && closeAll()
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      clearTimeout(timer.current)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [])

  const mouse = (fn) => (e) => e.pointerType === 'mouse' && fn()

  return (
    <motion.header
      ref={root}
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
      className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center px-4"
      onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && closeAll()}
    >
      <nav aria-label="Main" onPointerLeave={mouse(() => hide())} className="site-header pointer-events-auto flex w-full max-w-[1130px] items-center justify-between rounded-full border border-line bg-panel/85 py-1.5 pr-1.5 pl-4 shadow-[0_10px_34px_-12px_rgb(0_0_0/.22)] backdrop-blur-xl">
        <SmartLink href="/" onClick={closeAll} className="flex shrink-0 items-center gap-1.5" aria-label={`${brand.fullName}, home`}>
          <Emblem className="h-[34px]" weight={9} />
          <span className="display text-[25px] leading-none!">{brand.name}</span>
        </SmartLink>

        <ul className="hidden items-center gap-0.5 nav:flex">
          {nav.items.map((item, i) => {
            const current = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <li key={item.href} onPointerEnter={mouse(() => (item.panel ? show(i) : hide(0)))}>
                {/* A click goes to the page; hovering, or the down arrow key, opens the panel */}
                <SmartLink
                  href={item.href}
                  onClick={closeAll}
                  aria-current={current ? 'page' : undefined}
                  aria-expanded={item.panel ? open === i : undefined}
                  aria-controls={item.panel ? 'mega-menu' : undefined}
                  onKeyDown={(e) => { if (e.key === 'ArrowDown' && item.panel) { e.preventDefault(); show(i) } }}
                  className={`flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-[14px] font-semibold tracking-[-.01em] whitespace-nowrap transition-colors duration-200 ${open === i ? 'border-line bg-ink/6 text-ink' : current ? 'border-transparent bg-ink/6 text-ink' : 'border-transparent text-ink/80 hover:text-ink'}`}
                >
                  {item.label}
                  {item.panel && <Chevron className={`h-3 w-3 opacity-75 transition-transform duration-300 ${open === i ? 'rotate-180' : ''}`} />}
                </SmartLink>
              </li>
            )
          })}
        </ul>

        <div className="flex items-center gap-1">
          <button type="button" className={iconButton} aria-label="Search" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K /" onClick={() => { closeAll(); openDialog('search') }}><Search className="h-4 w-4" /></button>
          <button type="button" className={iconButton} aria-label="Dark theme" aria-pressed={dark} onClick={toggleTheme}>
            <motion.span key={dark ? 'sun' : 'moon'} initial={{ rotate: -60, scale: 0.5, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 0.4, ease: EASE }}>
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </motion.span>
          </button>
          <SmartLink href={nav.cta.href} onClick={closeAll} className="ml-1 hidden h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold whitespace-nowrap text-on-ink sm:flex transition-transform duration-300 ease-air hover:scale-[1.02]">
            {nav.cta.label} <ArrowRight />
          </SmartLink>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-ink/6 nav:hidden" aria-expanded={mobile} aria-label={mobile ? 'Close menu' : 'Open menu'} onClick={() => setMobile(!mobile)}>
            {mobile ? <Close /> : <svg viewBox="0 0 24 24" className="h-4 w-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 9h16M4 15h16" /></svg>}
          </button>
        </div>
      </nav>

      {/* Desktop mega-menu: one panel shell that resizes as you move between items */}
      <AnimatePresence>
        {open !== null && nav.items[open]?.panel && (
          <motion.div
            id="mega-menu"
            data-panel
            onPointerEnter={mouse(() => show(open))}
            onPointerLeave={mouse(() => hide())}
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.32, ease: EASE }}
            className="pointer-events-auto relative mt-4 hidden origin-top before:absolute before:inset-x-0 before:-top-4 before:h-4 nav:block"
          >
            <div className="max-h-[calc(100vh-6.5rem)] overflow-y-auto rounded-[24px] border border-line bg-panel/95 p-2 shadow-[0_30px_70px_-24px_rgb(0_0_0/.4)] backdrop-blur-xl">
              <motion.div key={open} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: EASE }}>
                <MegaMenu item={nav.items[open].panel} onNavigate={closeAll} />
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobile && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.3, ease: EASE }}
            className="pointer-events-auto mt-2 max-h-[calc(100dvh-6rem)] w-full origin-top overflow-y-auto rounded-[24px] border border-line bg-panel p-2 shadow-2xl nav:hidden"
          >
            <ul>
              {nav.items.map((item) => (
                <li key={item.href} className="border-b border-line last:border-0">
                  {item.panel?.layout === 'projects' ? <MobileProjects item={item} onNavigate={closeAll} /> : (
                    <SmartLink href={item.href} onClick={closeAll} aria-current={pathname.startsWith(item.href) ? 'page' : undefined} className="display flex items-center justify-between px-3 py-3 text-[25px] aria-[current]:text-accent">{item.label}<ArrowRight className="h-4 w-4" /></SmartLink>
                  )}
                </li>
              ))}
            </ul>
            <SmartLink href={nav.cta.href} onClick={closeAll} className="mt-2 flex h-12 w-full items-center justify-center gap-1.5 rounded-[16px] bg-ink text-[15px] font-semibold text-on-ink sm:hidden">{nav.cta.label} <ArrowRight /></SmartLink>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}

function MobileProjects({ item, onNavigate }) {
  const { projects, all } = item.panel
  const rows = [...projects.map((p) => ({ ...p, title: p.name, text: `${p.status}, ${p.year}` })), { title: all.title, href: all.href }]
  return (
    <details className="group/d">
      <summary className="display flex cursor-pointer list-none items-center justify-between px-3 py-3 text-[25px] [&::-webkit-details-marker]:hidden">
        {item.label}
        <Chevron className="h-4 w-4 transition-transform duration-300 group-open/d:rotate-180" />
      </summary>
      <div className="grid gap-1.5 pb-3">
        {rows.map((r) => (
          <SmartLink key={r.title} href={r.href} onClick={onNavigate} className="flex w-full items-center gap-3 rounded-[14px] bg-stone p-2.5 text-left">
            {r.tint && <span className="h-11 w-11 shrink-0 overflow-hidden rounded-[10px]"><Media src={r.image} focus={r.focus} tint={r.tint} /></span>}
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold">{r.title}</span>
              {r.text && <span className="block text-[13px] leading-snug text-muted">{r.text}</span>}
            </span>
          </SmartLink>
        ))}
      </div>
    </details>
  )
}
