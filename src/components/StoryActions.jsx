import { useEffect, useRef, useState } from 'react'
import { siteContent } from '../data/siteContent'
import { Check, Download, Facebook, Link, LinkedIn, Share, WhatsApp } from './Icons'

const button = 'inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[14px] font-semibold transition-colors hover:bg-stone disabled:opacity-60'
const row = 'flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left hover:bg-stone'

/** Share, and for blog articles Download PDF. */
export default function StoryActions({ story, pdf, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      {pdf && <PdfButton story={story} />}
      <ShareButton title={story.title} />
    </div>
  )
}

function PdfButton({ story }) {
  const [state, setState] = useState('Download PDF')
  const download = async () => {
    setState('Making the PDF…')
    try {
      const { downloadPdf } = await import('../lib/pdf')
      await downloadPdf(story, siteContent.brand)
      setState('Download PDF')
    } catch { setState('Did not work. Try again') }
  }
  return <button type="button" onClick={download} disabled={state.endsWith('…')} className={button}><Download className="h-4 w-4" /><span role="status">{state}</span></button>
}

/** Phones open their own share sheet. Computers get a short menu. */
function ShareButton({ title }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const root = useRef(null)
  const url = window.location.href.split('#')[0]
  const [u, t] = [url, title].map(encodeURIComponent)

  useEffect(() => {
    if (!open) return
    const away = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !root.current.contains(e.target))) setOpen(false) }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', away)
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', away) }
  }, [open])

  const share = () => {
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) navigator.share({ title, url }).catch(() => {}) // closed without sharing
    else setOpen(!open)
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch { window.prompt('Copy this link', url) }
  }
  const places = [['WhatsApp', WhatsApp, `https://wa.me/?text=${t}%20${u}`], ['Facebook', Facebook, `https://www.facebook.com/sharer/sharer.php?u=${u}`], ['LinkedIn', LinkedIn, `https://www.linkedin.com/sharing/share-offsite/?url=${u}`]]

  return (
    <div ref={root} className="relative">
      <button type="button" onClick={share} aria-expanded={open} className={button}><Share className="h-4 w-4" />Share</button>
      {open && (
        <ul className="absolute top-full right-0 z-20 mt-2 w-[200px] rounded-[18px] border border-line bg-panel p-1.5 text-[14px] leading-normal font-semibold shadow-xl">
          {places.map(([name, Icon, href]) => <li key={name}><a href={href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className={row}><Icon className="h-[18px] w-[18px]" />{name}</a></li>)}
          <li><button type="button" onClick={copy} className={row}>{copied ? <Check className="h-[18px] w-[18px] text-accent" /> : <Link className="h-[18px] w-[18px]" />}<span role="status">{copied ? 'Link copied' : 'Copy link'}</span></button></li>
        </ul>
      )}
    </div>
  )
}
