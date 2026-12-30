import { useState } from 'react'
import { siteContent } from '../data/siteContent'
import Dialog from './Dialog'
import { Close } from './Icons'

const KEY = 'cookie-preferences'
const c = siteContent.cookies

const read = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}

/** Phones and tablets have a link in the footer instead, so that nothing covers the text */
export function CookieButton({ onOpen }) {
  return (
    <button type="button" onClick={onOpen} aria-haspopup="dialog" className="fixed right-4 bottom-4 z-40 hidden rounded-full lg:block border border-line bg-panel/90 px-3.5 py-[7px] text-[10px] font-semibold tracking-[.14em] text-muted uppercase shadow-sm backdrop-blur transition hover:bg-panel hover:text-ink">
      {c.button}
    </button>
  )
}

export function CookieModal({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="cookie-title" className="w-full max-w-[480px] rounded-[28px] bg-paper p-7 shadow-2xl sm:p-9">
      <Form onClose={onClose} />
    </Dialog>
  )
}

function Form({ onClose }) {
  const [prefs, setPrefs] = useState(read)
  const save = (next) => {
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage blocked: choice lasts for this visit only */ }
    onClose()
  }
  return (
    <>
      <button type="button" onClick={onClose} aria-label={c.closeLabel} className="absolute top-5 right-5 grid h-9 w-9 place-items-center rounded-full bg-stone transition hover:rotate-90"><Close className="h-4 w-4" /></button>
      <h2 id="cookie-title" className="display pr-10 text-[34px]">{c.title}</h2>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{c.text}</p>
      <ul className="mt-6 space-y-2">
        {c.options.map((o) => (
          <li key={o.id}>
            <label className={`flex items-center justify-between gap-5 rounded-2xl bg-stone p-4 ${o.locked ? '' : 'cursor-pointer'}`}>
              <span>
                <span className="block text-[15px] font-semibold">{o.title}</span>
                <span className="mt-0.5 block text-[13px] text-muted">{o.text}</span>
              </span>
              <input type="checkbox" className="peer sr-only" checked={o.locked || !!prefs[o.id]} disabled={o.locked} onChange={(e) => setPrefs({ ...prefs, [o.id]: e.target.checked })} />
              <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/20 transition peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:opacity-40 after:absolute after:top-[3px] after:left-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-page after:transition-transform peer-checked:after:translate-x-5" />
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-2.5">
        <button type="button" onClick={() => save(prefs)} className="rounded-full bg-ink px-5 py-2.5 text-[14px] font-semibold text-on-ink transition hover:scale-[1.02]">{c.save}</button>
        <button type="button" onClick={() => save(Object.fromEntries(c.options.map((o) => [o.id, true])))} className="rounded-full border border-line px-5 py-2.5 text-[14px] font-semibold transition hover:scale-[1.02] hover:bg-panel">{c.acceptAll}</button>
      </div>
    </>
  )
}
