import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useStore } from './store'
import { ago, Button, Card, ConfirmButton, Notice, useLoad } from './ui'

export const MESSAGE = { contact: { one: 'Message', many: 'Messages' }, join: { one: 'Application', many: 'Applications' }, sponsor: { one: 'Sponsor inquiry', many: 'Sponsors' } }
const who = (m) => m.fields.name ?? `${m.fields.first_name} ${m.fields.last_name}`
export const titleOf = (m) => `${who(m)}${m.fields.subject ? `: ${m.fields.subject}` : m.fields.team ? `: ${m.fields.team}` : m.fields.organization ? `, ${m.fields.organization}` : ''}`
const LABELS = { first_name: 'First name', last_name: 'Last name', team: 'Preferred sub-team', level: 'Partnership level' }
const label = (k) => LABELS[k] ?? k[0].toUpperCase() + k.slice(1)

export default function Inbox() {
  const { call } = useStore()
  const { item } = useParams()
  const navigate = useNavigate()
  const [data, error, setData] = useLoad(() => call('/messages'))
  const [type, setType] = useState('all')
  const [problem, setProblem] = useState('')
  const messages = data?.messages
  const current = messages?.find((m) => m.id === item)
  const change = (next) => setData({ messages: next })

  const mark = async (m, read) => {
    try {
      await call(`/messages/${m.id}`, { method: 'PATCH', body: { read } })
      change(messages.map((x) => (x.id === m.id ? { ...x, read } : x)))
    } catch (e) { setProblem(e.message) }
  }
  // Opening a message marks it as read
  const unread = current && !current.read ? current.id : null
  useEffect(() => { if (unread) mark(current, true) }, [item]) // oxlint-disable-line react/exhaustive-deps
  useEffect(() => { if (unread && messages) mark(current, true) }, [!!messages]) // oxlint-disable-line react/exhaustive-deps

  if (!messages) return error ? <Notice>{error}</Notice> : null
  const shown = messages.filter((m) => type === 'all' || m.type === type)
  const remove = async (m) => {
    try {
      await call(`/messages/${m.id}`, { method: 'DELETE', body: {} })
      change(messages.filter((x) => x.id !== m.id))
      navigate('/admin/inbox')
    } catch (e) { setProblem(e.message) }
  }
  if (!messages.length) return <Card><p className="py-10 text-center text-[16px] text-muted">No messages yet. The contact, join and sponsor forms on the website send them here.</p></Card>
  return (
    <div className="space-y-4">
      {problem && <Notice>{problem}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        {['all', ...Object.keys(MESSAGE)].map((t) => <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={`h-9 rounded-full px-4 text-[14px] font-semibold ${type === t ? 'bg-ink text-on-ink' : 'bg-stone'}`}>{t === 'all' ? 'All' : MESSAGE[t].many} <span className="opacity-60">{t === 'all' ? messages.length : messages.filter((m) => m.type === t).length}</span></button>)}
        <Button className="ml-auto" look="line" disabled={!shown.length} onClick={() => download(shown)}>Download as spreadsheet</Button>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[360px_1fr]">
        <ul className={`overflow-hidden rounded-[22px] border border-line bg-panel lg:max-h-[74vh] lg:overflow-y-auto ${current ? 'hidden lg:block' : ''}`}>
          {shown.map((m) => (
            <li key={m.id} className="border-b border-line last:border-0">
              <button type="button" aria-current={m === current || undefined} onClick={() => navigate(`/admin/inbox/${m.id}`)} className={`flex w-full gap-3 px-4 py-3.5 text-left ${m === current ? 'bg-mist' : 'hover:bg-stone'}`}>
                <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${m.read ? 'bg-transparent' : 'bg-accent'}`} />
                <span className="min-w-0 flex-1"><span className="flex justify-between gap-3"><span className={`truncate text-[15px] ${m.read ? 'font-medium' : 'font-bold'}`}>{who(m)}{!m.read && <span className="sr-only"> (unread)</span>}</span><span className="shrink-0 text-[13px] text-muted">{ago(m.at)}</span></span><span className="block truncate text-[13px] text-muted">{MESSAGE[m.type].one}: {m.fields.subject ?? m.fields.team ?? m.fields.organization}</span></span>
              </button>
            </li>
          ))}
          {!shown.length && <li className="p-6 text-[15px] text-muted">None of this kind.</li>}
        </ul>
        {current ? (
          <Card>
            <button type="button" onClick={() => navigate('/admin/inbox')} className="mb-4 text-[14px] font-semibold text-accent lg:hidden">Back to all messages</button>
            <h2 className="text-[24px] leading-snug font-semibold tracking-[-.02em]">{titleOf(current)}</h2>
            <p className="mt-1 text-[14px] text-muted">{MESSAGE[current.type].one}, {new Date(current.at).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}</p>
            <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
              {Object.entries(current.fields).filter(([k]) => k !== 'message').map(([k, v]) => <div key={k}><dt className="text-[13px] text-muted">{label(k)}</dt><dd className="mt-0.5 text-[15px] font-semibold wrap-anywhere">{v}</dd></div>)}
            </dl>
            <p className="mt-6 rounded-[16px] bg-stone p-5 text-[16px] leading-[1.65] wrap-anywhere whitespace-pre-wrap">{current.fields.message}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <a href={`mailto:${encodeURIComponent(current.fields.email).replace('%40', '@')}?subject=${encodeURIComponent(`Re: ${current.fields.subject ?? MESSAGE[current.type].one}`)}`} className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink">Reply by email</a>
              <Button onClick={() => { mark(current, false); navigate('/admin/inbox') }}>Mark as unread</Button>
              <ConfirmButton small={false} label="Delete" onConfirm={() => remove(current)} />
            </div>
          </Card>
        ) : <p className="hidden rounded-[22px] border border-line p-16 text-center text-[15px] text-muted lg:block">Choose a message to read it</p>}
      </div>
    </div>
  )
}

function download(messages) {
  const columns = [...new Set(messages.flatMap((m) => Object.keys(m.fields)))]
  // A leading = + - @ would run as a formula when the file is opened, so it gets an apostrophe
  const cell = (v = '') => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`
  const rows = [['Date', 'Kind', ...columns.map(label)], ...messages.map((m) => [m.at, MESSAGE[m.type].one, ...columns.map((c) => m.fields[c])])]
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' }))
  Object.assign(document.createElement('a'), { href: url, download: 'uart-messages.csv' }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
