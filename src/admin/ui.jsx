import { useEffect, useState } from 'react'
import { Eye, EyeOff } from '../components/Icons'

export const input = 'block w-full rounded-[12px] border border-line bg-panel px-3.5 py-2.5 text-[15px] text-ink outline-none transition-colors placeholder:text-muted/80 focus:border-accent'

const LOOK = {
  main: 'bg-ink text-on-ink hover:opacity-90',
  soft: 'bg-stone text-ink hover:bg-mist',
  line: 'border border-line text-ink hover:bg-stone',
  danger: 'bg-[#b3261e] text-white hover:opacity-90',
}
export function Button({ look = 'soft', small = false, className = '', ...rest }) {
  return <button type="button" className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition disabled:cursor-default disabled:opacity-45 ${small ? 'h-8 px-3.5 text-[13px]' : 'h-10 px-5 text-[14px]'} ${LOOK[look]} ${className}`} {...rest} />
}

/** A password box with an eye button that shows what was typed. */
export function PasswordInput({ className = '', ...rest }) {
  const [shown, setShown] = useState(false)
  const Icon = shown ? EyeOff : Eye
  return (
    <span className={`relative block ${className}`}>
      <input required {...rest} type={shown ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`${input} pr-12! font-normal`} />
      <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Hide password' : 'Show password'} title={shown ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-[12px] text-muted transition-colors hover:text-ink"><Icon className="h-5 w-5" /></button>
    </span>
  )
}

/** Asks once more before doing something that cannot be undone. */
export function ConfirmButton({ label, confirm = 'Yes, delete', onConfirm, small = true, ...rest }) {
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const id = setTimeout(() => setAsking(false), 4000)
    return () => clearTimeout(id)
  }, [asking])
  return asking
    ? <Button look="danger" small={small} onClick={() => { setAsking(false); onConfirm() }}>{confirm}</Button>
    : <Button small={small} onClick={() => setAsking(true)} {...rest}>{label}</Button>
}

export const Card = ({ title, aside, children, className = '' }) => (
  <section className={`rounded-[22px] border border-line bg-panel p-5 md:p-6 ${className}`}>
    {(title || aside) && <div className="mb-5 flex flex-wrap items-center justify-between gap-3">{title && <h2 className="text-[18px] font-semibold tracking-[-.02em]">{title}</h2>}{aside}</div>}
    {children}
  </section>
)

export const Notice = ({ children, tone = 'error' }) => <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-[14px] px-4 py-3 text-[14px] leading-[1.5] font-medium ${tone === 'error' ? 'bg-[#b3261e]/10 text-[#8c1d18] dark:text-[#ffb4ab]' : 'bg-accent/12 text-ink'}`}>{children}</p>

export const ago = (iso) => {
  const s = (Date.now() - new Date(iso)) / 1000
  const f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (s < 60) return 'just now'
  if (s < 3600) return f.format(-Math.floor(s / 60), 'minute')
  if (s < 86400) return f.format(-Math.floor(s / 3600), 'hour')
  if (s < 86400 * 14) return f.format(-Math.floor(s / 86400), 'day')
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}
export const bytes = (n) => (n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`)

/** Loads something from the backend when the screen opens. */
export function useLoad(load) {
  const [state, setState] = useState({ data: null, error: '' })
  useEffect(() => {
    let alive = true
    load().then((data) => alive && setState({ data, error: '' }), (e) => alive && setState({ data: null, error: e.message }))
    return () => { alive = false }
    // Runs once, when the screen opens
    // oxlint-disable-next-line react/exhaustive-deps
  }, [])
  return [state.data, state.error, (data) => setState({ data, error: '' })]
}
