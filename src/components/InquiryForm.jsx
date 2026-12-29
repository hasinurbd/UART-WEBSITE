import { useEffect, useId, useRef, useState } from 'react'
import { siteContent } from '../data/siteContent'
import { sendMessage } from '../lib/api'
import { ArrowRight } from './Icons'

const box = 'mt-2 block w-full rounded-[14px] border border-line bg-panel px-4 py-3 text-[16px] text-ink outline-none transition-colors placeholder:text-muted focus:border-accent'

/** A form that lands in the admin inbox. `fields`: { name, label, type?, options?, half?, required? }
    `preset` fills in answers chosen elsewhere on the page. */
export default function InquiryForm({ type, fields, button, done, preset }) {
  const id = useId()
  const [state, setState] = useState('idle') // idle | sending | sent | error
  const [problem, setProblem] = useState('')
  const { email } = siteContent.contact

  const formRef = useRef(null)
  const chosen = JSON.stringify(preset ?? {})
  useEffect(() => {
    for (const [name, value] of Object.entries(JSON.parse(chosen))) if (value && formRef.current) formRef.current.elements[name].value = value
  }, [chosen])

  async function submit(e) {
    e.preventDefault()
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    setState('sending')
    try {
      await sendMessage({ type, ...data })
      form.reset()
      setState('sent')
    } catch (error) {
      setProblem(error.message)
      setState('error')
    }
  }

  if (state === 'sent') {
    return (
      <div role="status" className="grid min-h-[260px] content-center rounded-[20px] bg-panel p-8">
        <p className="display text-[36px]">{done.title}</p>
        <p className="mt-3 max-w-[34em] text-[16px] leading-[1.6] text-muted">{done.text}</p>
        <button type="button" onClick={() => setState('idle')} className="mt-6 self-start justify-self-start text-[15px] font-semibold underline underline-offset-4">Send another</button>
      </div>
    )
  }
  return (
    <form ref={formRef} onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      {fields.map((f) => {
        const props = { id: id + f.name, name: f.name, required: f.required !== false, maxLength: f.type === 'textarea' ? 4000 : 160, className: box }
        return (
          <div key={f.name} className={f.half ? '' : 'sm:col-span-2'}>
            <label htmlFor={id + f.name} className="text-[15px] font-semibold">{f.label}{f.required === false && <span className="font-normal text-muted"> (optional)</span>}</label>
            {f.type === 'textarea' ? <textarea {...props} rows="5" />
              : f.type === 'select' ? <select {...props} defaultValue=""><option value="" disabled>Choose one</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                : <input {...props} type={f.type ?? 'text'} autoComplete={f.autoComplete} />}
          </div>
        )
      })}
      {/* People never see this; bots fill it in */}
      <div className="absolute -left-[9999px]" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:col-span-2">
        <button disabled={state === 'sending'} className="inline-flex h-12 items-center gap-1.5 rounded-full bg-ink px-6 text-[15px] font-semibold text-on-ink transition-transform duration-300 ease-air hover:scale-[1.02] disabled:opacity-60">{state === 'sending' ? 'Sending' : button} <ArrowRight /></button>
        {state === 'error' && <p role="alert" className="max-w-[30em] text-[15px] leading-snug">{problem} You can also write to <a href={`mailto:${email}`} className="font-semibold underline underline-offset-4">{email}</a>.</p>}
      </div>
    </form>
  )
}
