import { useId, useState } from 'react'
import { useStore } from './store'
import { ago, Button, Card, ConfirmButton, input, Notice, PasswordInput, useLoad } from './ui'

export function History() {
  const { call, load, dirty } = useStore()
  const [data, error, setData] = useLoad(() => call('/history'))
  const [note, setNote] = useState(null)
  if (!data) return error ? <Notice>{error}</Notice> : null
  const restore = async (v) => {
    try {
      await call(`/history/${v.id}`, { method: 'POST', body: {} })
      await load()
      setData(await call('/history'))
      setNote({ tone: 'info', text: `The website is back to the version from ${new Date(v.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.` })
    } catch (e) { setNote({ tone: 'error', text: e.message }) }
  }
  return (
    <div className="space-y-4">
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      {dirty && <Notice tone="info">You have unpublished changes. Publish or discard them before restoring an earlier version.</Notice>}
      <Card>
        {data.versions.length ? (
          <ol>
            {data.versions.map((v, i) => (
              <li key={v.id} className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-line py-3.5 first:pt-0 last:border-0 last:pb-0">
                <div className="mr-auto"><p className="text-[15px] font-semibold">{new Date(v.at).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short' })}</p><p className="text-[14px] text-muted">{v.note === 'Original content' ? v.note : `${v.note || 'Published'} by ${v.by}, ${ago(v.at)}`}</p></div>
                {i === 0 ? <span className="rounded-full bg-accent/15 px-3 py-1.5 text-[13px] font-semibold">On the website now</span> : <ConfirmButton label="Restore" confirm="Yes, restore this" disabled={dirty} onConfirm={() => restore(v)} />}
              </li>
            ))}
          </ol>
        ) : <p className="text-[15px] text-muted">Each time you publish, the version is kept here so you can go back to it. The latest 40 are kept.</p>}
      </Card>
    </div>
  )
}

export function Settings() {
  return <div className="grid items-start gap-5 xl:grid-cols-2"><MapsKey /><Password /><Accounts /></div>
}

/** A small form with its own save button and message. */
function useForm(run) {
  const [state, setState] = useState({ busy: false })
  const submit = async (e) => {
    e.preventDefault()
    const form = e.currentTarget
    setState({ busy: true })
    try { setState({ busy: false, tone: 'info', text: await run(Object.fromEntries(new FormData(form)), form) }) } catch (error) { setState({ busy: false, tone: 'error', text: error.message }) }
  }
  return [submit, state.busy, state.text && <Notice tone={state.tone}>{state.text}</Notice>]
}
function Labeled({ label, ...props }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-semibold">{label}</label>
      {props.type === 'password' ? <PasswordInput id={id} className="mt-1.5" {...props} /> : <input id={id} required className={`${input} mt-1.5 font-normal`} {...props} />}
    </div>
  )
}

function MapsKey() {
  const { call } = useStore()
  const [data, error] = useLoad(() => call('/settings'))
  const [submit, busy, message] = useForm(async (f) => { await call('/settings', { method: 'PUT', body: f }); return f.google_maps_api_key ? 'Saved. The contact section now shows the Google map.' : 'Saved. The contact section shows the dotted map.' })
  return (
    <Card title="Google Maps">
      <p className="mb-4 text-[14px] leading-[1.6] text-muted">Paste a key for the Maps Embed API to show a real map in the contact section. Visitors can see this key, so limit it to your website’s address in Google Cloud.</p>
      {error && <Notice>{error}</Notice>}
      {data && <form onSubmit={submit} className="space-y-4"><Labeled label="Maps key" name="google_maps_api_key" defaultValue={data.google_maps_api_key} required={false} autoComplete="off" spellCheck={false} />{message}<Button type="submit" look="main" disabled={busy}>Save key</Button></form>}
    </Card>
  )
}

function Password() {
  const { call, session, onSession } = useStore()
  const [submit, busy, message] = useForm(async (f, form) => { onSession(await call('/password', { method: 'PUT', body: f })); form.reset(); return 'Password changed. Other devices were signed out.' })
  return (
    <Card title="Your password">
      <form onSubmit={submit} className="space-y-4">
        <input type="text" hidden readOnly autoComplete="username" value={session.user.username} />
        <Labeled label="Current password" name="current" type="password" autoComplete="current-password" />
        <Labeled label="New password, at least 10 characters" name="password" type="password" minLength={10} autoComplete="new-password" />
        {message}<Button type="submit" look="main" disabled={busy}>Change password</Button>
      </form>
    </Card>
  )
}

function Accounts() {
  const { call, session } = useStore()
  const [data, error, setData] = useLoad(() => call('/users'))
  const [problem, setProblem] = useState('')
  const [submit, busy, message] = useForm(async (f, form) => { setData(await call('/users', { method: 'POST', body: f })); form.reset(); return `${f.name} can sign in now. Tell them the password in person or by phone.` })
  const remove = async (u) => { try { setProblem(''); setData(await call(`/users/${u.id}`, { method: 'DELETE', body: {} })) } catch (e) { setProblem(e.message) } }
  return (
    <Card title="Who can sign in" className="xl:col-span-2">
      {(error || problem) && <Notice>{error || problem}</Notice>}
      <ul className="mb-7">{data?.users.map((u) => <li key={u.id} className="flex items-center gap-4 border-b border-line py-3"><span className="mr-auto"><span className="block text-[15px] font-semibold">{u.name}{u.id === session.user.id && ' (you)'}</span><span className="text-[14px] text-muted">{u.username}</span></span>{u.id !== session.user.id && <ConfirmButton label="Remove" confirm="Yes, remove" onConfirm={() => remove(u)} />}</li>)}</ul>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
        <Labeled label="Name" name="name" autoComplete="off" /><Labeled label="Email or username" name="username" autoComplete="off" autoCapitalize="none" /><Labeled label="First password" name="password" type="password" minLength={10} autoComplete="new-password" />
        <div className="flex flex-wrap items-center gap-4 sm:col-span-3"><Button type="submit" look="main" disabled={busy}>Add account</Button>{message}</div>
      </form>
    </Card>
  )
}
