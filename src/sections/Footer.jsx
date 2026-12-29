import { useLayoutEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import Media from '../components/Media'
import { Emblem } from '../components/Brand'
import { ArrowRight } from '../components/Icons'

/** Sizes the wordmark so logo + name always span the full width, whatever their proportions. */
function Wordmark() {
  const row = useRef(null)
  const mark = useRef(null)
  const [size, setSize] = useState(null)
  useLayoutEffect(() => {
    let alive = true
    let width = 0
    const fit = () => {
      if (!alive || !row.current) return
      const probe = 100
      mark.current.style.fontSize = `${probe}px`
      const perPx = mark.current.getBoundingClientRect().width / probe
      mark.current.style.fontSize = ''
      setSize(Math.min(row.current.clientWidth / perPx, window.innerHeight * 0.75))
    }
    const ro = new ResizeObserver(([e]) => {
      if (e.contentRect.width === width) return // our own height change, not a new layout
      width = e.contentRect.width
      fit()
    })
    ro.observe(row.current)
    const img = mark.current.querySelector('img')
    img?.addEventListener('load', fit)
    document.fonts.load('400 100px Corben').then(fit, fit)
    return () => { alive = false; ro.disconnect(); img?.removeEventListener('load', fit) }
  }, [])
  return (
    <div ref={row} style={{ fontSize: size ?? '16vw' }}>
      <div ref={mark} className="flex w-max items-center gap-[.16em] leading-none" role="img" aria-label={siteContent.brand.fullName}>
        <Emblem className="h-[1.02em] max-w-none shrink-0" weight={13} />
        <span className="shrink-0 translate-y-[.06em] font-display tracking-[-.05em] whitespace-nowrap [-webkit-text-stroke:.022em_currentColor]">{siteContent.brand.name}</span>
      </div>
    </div>
  )
}

export default function Footer() {
  const { footer: c, contact } = siteContent
  const scene = useRef(null)
  const reduced = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: scene, offset: ['start end', 'end end'] })
  const y = useTransform(scrollYProgress, [0, 1], [reduced ? '0%' : '-18%', '0%'])
  return (
    <footer className="relative bg-paper">
      <div className="relative z-10 rounded-b-[clamp(36px,5vw,96px)] bg-paper px-5 pt-20 pb-[clamp(32px,4vw,80px)] md:px-16 md:pt-28">
        <div className="grid gap-14 md:grid-cols-[1.35fr_1fr]">
          <Reveal>
            <h2 className="display max-w-[8em] text-[clamp(46px,5.2vw,96px)]">{c.title}</h2>
            <p className="mt-5 max-w-[34em] text-[16px] leading-[1.6] text-muted">{c.text}</p>
            <SmartLink href={c.cta.href} className="mt-7 inline-flex h-[38px] items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-semibold text-on-ink transition-transform duration-300 ease-air hover:scale-[1.02]">{c.cta.label} <ArrowRight /></SmartLink>
          </Reveal>
          <Reveal as="nav" delay={0.1} aria-label="Footer" className="grid grid-cols-3 gap-6 text-[13px]">
            {c.columns.map((col) => (
              <div key={col.title}>
                <h3 className="text-muted">{col.title}</h3>
                <ul className="mt-3 space-y-2">
                  {col.links.map((l) => <li key={l.label}><SmartLink href={l.href} className="text-left font-semibold underline-offset-4 hover:underline">{l.label}</SmartLink></li>)}
                </ul>
              </div>
            ))}
          </Reveal>
        </div>
        <div className="mt-16 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between md:mt-36">
          <p className="text-[12px] leading-[1.6] font-medium">
            <a href={`mailto:${contact.email}`} className="block break-all underline-offset-4 hover:underline">{contact.email}</a>
            <a href={contact.phoneHref} className="block underline-offset-4 hover:underline">{contact.phone}</a>
            {c.social.map((s) => <a key={s.label} href={s.url} target="_blank" rel="noreferrer" className="mt-2 mr-4 inline-block underline-offset-4 hover:underline">{s.label}</a>)}
          </p>
          <p className="text-[12px] sm:text-right leading-[1.6] font-medium">{c.legal.map((l) => <span key={l} className="block">{l}</span>)}</p>
        </div>
        <Reveal amount={0.1} className="mt-10 md:mt-14"><Wordmark /></Reveal>
      </div>
      <div ref={scene} className="relative -mt-[100px] h-[clamp(440px,calc(56vw+70px),960px)] overflow-hidden bg-[#040819]">
        <motion.div style={{ y }} className="absolute inset-0 top-[30px]"><Media {...c.scene} /></motion.div>
      </div>
    </footer>
  )
}
