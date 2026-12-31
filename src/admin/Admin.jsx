import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useParams, Routes, Route } from 'react-router'
import { api } from '../lib/api'
import { toggleTheme, useTheme } from '../lib/theme'
import { Emblem } from '../components/Brand'
import { ArrowUp, Close, Moon, Sun } from '../components/Icons'
import Dashboard from './Dashboard'
import { Fields } from './fields'
import Inbox from './Inbox'
import { MediaScreen, Thumb } from './media'
import { SCREENS } from './schema'
import { History, Settings } from './Settings'
import { getIn, StoreProvider, useStore } from './store'
import { Button, Card, ConfirmButton, input, Notice, PasswordInput } from './ui'

export default function Admin() {
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    document.title = 'Dashboard | UART'
    api('/session').then(setSession, (e) => setError(e.message))
  }, [])
  if (error) return <Gate title="Dashboard"><Notice>{error}</Notice></Gate>
  if (!session) return null
  if (!session.user) return <Gate title="Sign in">{session.missing?.length ? <Setup {...session} /> : <SignIn onSession={setSession} />}</Gate>
  return <StoreProvider session={session} onSession={setSession}><Shell /></StoreProvider>
}

/* ------------------------------------------------------------------ sign-in */

const Gate = ({ title, children }) => (
  <main className="grid min-h-svh place-items-center bg-paper p-5">
    <div className="w-full max-w-[440px] rounded-[28px] border border-line bg-panel p-7 shadow-[0_30px_70px_-40px_rgb(0_0_0/.4)] sm:p-10">
      <Emblem className="h-14" />
      <h1 className="display mt-6 text-[38px]">{title}</h1>
      <div className="mt-6">{children}</div>
    </div>
  </main>
)

/** Shown on a new website, until its owner has connected everything the dashboard needs. */
const STEPS = {
  vercel: {
    intro: 'In your Vercel project:',
    database: <>Open <strong>Storage</strong>, choose <strong>Neon</strong> and connect it to this project.</>,
    login: <>Open <strong>Settings, Environment Variables</strong> and add <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code>.</>,
    last: <>Open <strong>Deployments</strong> and redeploy the latest one.</>,
  },
  other: {
    intro: 'In your host’s environment variables, or in the .env file on your server:',
    database: <>Add <code>DATABASE_URL</code>, the address of your PostgreSQL database.</>,
    login: <>Add <code>ADMIN_EMAIL</code> and <code>ADMIN_PASSWORD</code>.</>,
    last: 'Restart the website.',
  },
}
const Setup = ({ missing, vercel, steps = STEPS[vercel ? 'vercel' : 'other'] }) => (
  <div className="text-[15px] leading-[1.6]">
    <p>The dashboard is almost ready. {steps.intro}</p>
    <ol className="mt-4 list-decimal space-y-3 pl-5">{missing.map((x) => <li key={x}>{steps[x]}</li>)}<li>{steps.last}</li></ol>
  </div>
)

function SignIn({ onSession }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setError('')
    try { onSession(await api('/login', { method: 'POST', body: { ...f, save: f.save === 'on' } })) } catch (x) { setError(x.message); setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-[14px] font-semibold">Email or username<input required name="username" autoComplete="username" autoCapitalize="none" autoFocus className={`${input} mt-1.5 font-normal`} /></label>
      <div>
        <label htmlFor="password" className="block text-[14px] font-semibold">Password</label>
        <PasswordInput id="password" name="password" autoComplete="current-password" className="mt-1.5" />
      </div>
      <label className="flex cursor-pointer items-start gap-3 py-1 text-[14px]">
        <input type="checkbox" name="save" className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-[var(--color-accent)]" />
        <span><span className="block font-semibold">Save my login on this device</span><span className="block text-muted">You stay signed in for 30 days. Don’t use this on a shared computer.</span></span>
      </label>
      {error && <Notice>{error}</Notice>}
      <Button type="submit" look="main" disabled={busy} className="h-12! w-full text-[15px]!">Sign in</Button>
    </form>
  )
}

/* -------------------------------------------------------------------- shell */

const MORE = [['inbox', 'Inbox'], ['media', 'Pictures & files'], ['history', 'History'], ['settings', 'Settings']]

function Shell() {
  const { content, session, onSession, status, expired, setExpired, dirty } = useStore()
  const dark = useTheme() === 'dark'
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  if (!content) return status.kind === 'error' ? <Gate title="Dashboard"><Notice>{status.text}</Notice></Gate> : null

  const link = ({ isActive }) => `flex h-10 items-center rounded-[12px] px-3.5 text-[15px] font-semibold transition-colors ${isActive ? 'bg-ink text-on-ink' : 'hover:bg-mist'}`
  const signOut = async () => { await api('/logout', { method: 'POST', body: {} }).catch(() => {}); onSession({ user: null, setup: false }) }
  const nav = (
    <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-0.5" onClick={(e) => e.target.closest('a') && setMenu(false)}>
      <NavLink end to="/admin" className={link}>Overview</NavLink>
      {MORE.slice(0, 1).map(([id, label]) => <NavLink key={id} to={`/admin/${id}`} className={link}>{label}</NavLink>)}
      <p className="mt-5 mb-1 px-3.5 text-[13px] text-muted">Website</p>
      {SCREENS.map((s) => <NavLink key={s.id} to={`/admin/${s.id}`} className={link}>{s.label}</NavLink>)}
      <p className="mt-5 mb-1 px-3.5 text-[13px] text-muted">Manage</p>
      {MORE.slice(1).map(([id, label]) => <NavLink key={id} to={`/admin/${id}`} className={link}>{label}</NavLink>)}
      <div className="mt-auto flex items-center gap-1 pt-6 pl-3.5">
        <span className="mr-auto min-w-0"><span className="block truncate text-[14px] font-semibold">{session.user.name}</span><button type="button" onClick={signOut} disabled={dirty} title={dirty ? 'Publish or discard your changes first' : undefined} className="text-[13px] text-muted underline underline-offset-4 disabled:opacity-50">Sign out</button></span>
        <button type="button" onClick={toggleTheme} aria-label="Dark theme" aria-pressed={dark} className="grid h-10 w-10 place-items-center rounded-full hover:bg-mist">{dark ? <Sun /> : <Moon />}</button>
      </div>
    </nav>
  )
  return (
    <div className="min-h-svh bg-paper lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="sticky top-0 hidden h-svh flex-col overflow-y-auto border-r border-line bg-stone p-4 lg:flex">
        <a href="/" target="_blank" rel="noreferrer" className="mb-6 flex items-center gap-2 px-2 pt-1"><Emblem className="h-9" /><span className="display text-[23px] leading-none!">{content.site_meta.short_name}</span><span className="ml-auto text-muted"><ArrowUp /></span></a>
        {nav}
      </aside>
      <div className="min-w-0">
        <SaveBar menu={menu} onMenu={() => setMenu(!menu)} />
        {menu && <div className="fixed inset-x-0 top-[60px] bottom-0 z-40 flex overflow-y-auto bg-stone p-4 lg:hidden">{nav}</div>}
        <main className="mx-auto max-w-[1180px] px-4 pt-7 pb-24 md:px-8">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="inbox/:item?" element={<><Title>Inbox</Title><Inbox /></>} />
            <Route path="media" element={<><Title>Pictures & files</Title><MediaScreen /></>} />
            <Route path="history" element={<><Title>History</Title><History /></>} />
            <Route path="settings" element={<><Title>Settings</Title><Settings /></>} />
            <Route path=":screen/:item?" element={<Editor />} />
          </Routes>
        </main>
      </div>
      {expired && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-[#02040d]/60 p-4 backdrop-blur-md">
          <div role="dialog" aria-modal="true" aria-labelledby="again" className="w-full max-w-[420px] rounded-[26px] bg-panel p-7">
            <h2 id="again" className="display text-[30px]">Sign in again</h2>
            <p className="mt-2 mb-5 text-[15px] leading-[1.55] text-muted">Your session has ended. Your changes are still here.</p>
            <SignIn onSession={(s) => { onSession(s); setExpired(false) }} />
          </div>
        </div>
      )}
    </div>
  )
}

const Title = ({ children }) => <h1 className="display mb-7 text-[clamp(32px,3.600vw,46px)]">{children}</h1>

function SaveBar({ menu, onMenu }) {
  const { dirty, status, save, discard, load } = useStore()
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (dirty && status.kind !== 'saving') save() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dirty, status, save])
  const text = status.kind === 'saving' ? 'Publishing' : status.kind === 'saved' ? 'Published' : dirty ? 'Unpublished changes' : ''
  return (
    <div className="sticky top-0 z-50 border-b border-line bg-panel/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[60px] max-w-[1180px] items-center gap-2 px-4 md:px-8">
        <button type="button" onClick={onMenu} aria-expanded={menu} className="mr-1 inline-flex h-9 items-center gap-2 rounded-full bg-stone px-4 text-[14px] font-semibold lg:hidden">{menu ? <><Close className="h-3.5 w-3.5" />Close</> : 'Menu'}</button>
        <p role="status" className="mr-auto flex min-w-0 items-center gap-2 truncate text-[14px] font-semibold">{text && <span className={`h-2 w-2 shrink-0 rounded-full ${status.kind === 'saved' ? 'bg-accent' : 'bg-[#d9822b]'}`} />}<span className={dirty && status.kind === 'idle' ? 'hidden sm:inline' : ''}>{text}</span></p>
        {dirty && <ConfirmButton small={false} label="Discard" confirm="Yes, discard" onConfirm={discard} />}
        <Button look="main" disabled={!dirty || status.kind === 'saving'} onClick={save}>Publish</Button>
      </div>
      {status.kind === 'error' && <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-3 px-4 pb-3 md:px-8"><div className="min-w-0 flex-1"><Notice>{status.text}</Notice></div>{status.conflict && <ConfirmButton small={false} label="Reload" confirm="Yes, drop my changes" onConfirm={load} />}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ editing */

function Editor() {
  const { screen, item } = useParams()
  const s = SCREENS.find((x) => x.id === screen)
  if (!s) return <><Title>Not found</Title><p className="text-[16px]">This part of the dashboard does not exist. <Link to="/admin" className="font-semibold underline">Go to the overview</Link></p></>
  if (s.parts) return <Parts key={s.id} s={s} />
  return item === undefined ? <Collection key={s.id} s={s} /> : <Entry key={`${s.id}${item}`} s={s} item={item} />
}

const View = ({ href, children = 'View page' }) => <a href={href} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-semibold hover:bg-stone">{children} <ArrowUp /></a>

function Parts({ s }) {
  return (
    <>
      <div className="flex items-start justify-between gap-4"><Title>{s.label}</Title><View href={s.view} /></div>
      <div className="space-y-5">{s.parts.map((p) => <Card key={p.title} title={p.title}><Fields fields={p.fields} path={p.path} /></Card>)}</div>
    </>
  )
}

function Collection({ s }) {
  const { content, update } = useStore()
  const [search, setSearch] = useState('')
  const items = getIn(content, s.collection)
  const image = s.fields.find((f) => f.type === 'image')?.key
  const shown = items.map((x, i) => [x, i]).filter(([x]) => `${x[s.title]} ${s.note(x)}`.toLowerCase().includes(search.toLowerCase()))
  const move = (i, by) => { const next = [...items]; next.splice(i + by, 0, ...next.splice(i, 1)); update(s.collection, next) }
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-4"><Title>{s.label}</Title><div className="mb-6 flex gap-2"><View href={s.view} /><Link to={`/admin/${s.id}/new`} className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-on-ink">Add {/^[aeiou]/.test(s.noun) ? 'an' : 'a'} {s.noun}</Link></div></div>
      {items.length > 8 && <input type="search" aria-label={`Search ${s.label}`} placeholder={`Search ${items.length} entries`} value={search} onChange={(e) => setSearch(e.target.value)} className={`${input} mb-4`} />}
      <ul className="overflow-hidden rounded-[22px] border border-line bg-panel">
        {shown.map(([x, i]) => (
          <li key={i} className="flex items-center gap-1 border-b border-line pr-3 last:border-0 hover:bg-stone">
            <Link to={`/admin/${s.id}/${i}`} className="flex min-w-0 flex-1 items-center gap-4 p-3">
              {image && <Thumb src={x[image]} className="h-14 w-[72px] shrink-0 rounded-[12px]" />}
              <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{x[s.title] || `Untitled ${s.noun}`}</span><span className="block truncate text-[13px] text-muted">{s.note(x)}</span></span>
            </Link>
            {!search && <><Move label={`Move ${x[s.title]} up`} up disabled={!i} onClick={() => move(i, -1)} /><Move label={`Move ${x[s.title]} down`} disabled={i === items.length - 1} onClick={() => move(i, 1)} /></>}
          </li>
        ))}
        {!shown.length && <li className="p-8 text-center text-[15px] text-muted">{items.length ? `Nothing matches “${search}”.` : `No ${s.noun} yet. Add the first one.`}</li>}
      </ul>
      <div className="mt-6"><Card title="Section heading"><Fields fields={s.heading.fields} path={s.heading.path} /></Card></div>
    </>
  )
}

const Move = ({ label, up = false, ...rest }) => <button type="button" aria-label={label} title={up ? 'Move up' : 'Move down'} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-mist disabled:opacity-25" {...rest}><svg viewBox="0 0 24 24" className={`h-4 w-4 ${up ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg></button>

function Entry({ s, item }) {
  const { content, saved, update } = useStore()
  const navigate = useNavigate()
  const items = getIn(content, s.collection)
  // "new" makes the entry, then moves to its own address
  useEffect(() => {
    if (item !== 'new') return
    const at = s.newest ? 0 : items.length
    update(s.collection, (list) => list.toSpliced(at, 0, s.blank()))
    navigate(`/admin/${s.id}/${at}`, { replace: true })
  }, []) // oxlint-disable-line react/exhaustive-deps
  if (item === 'new') return null
  const x = items[item]
  if (!x) return <><Title>{s.label}</Title><p className="text-[16px]">This entry no longer exists. <Link to={`/admin/${s.id}`} className="font-semibold underline">Back to {s.label}</Link></p></>
  const live = s.anchor || getIn(saved, s.collection).some((o) => o.slug === x.slug && x.slug)
  const remove = () => { update(s.collection, items.filter((_, i) => i !== +item)); navigate(`/admin/${s.id}`) }
  return (
    <>
      <Link to={`/admin/${s.id}`} className="text-[14px] font-semibold text-accent underline-offset-4 hover:underline">All {s.id === 'blog' ? 'articles' : s.label.toLowerCase()}</Link>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-x-6"><Title>{x[s.title] || `New ${s.noun}`}</Title><div className="mb-6 flex gap-2">{live && <View href={s.anchor ? s.view : `${s.view}/${x.slug}`} />}<ConfirmButton small={false} label="Delete" onConfirm={remove} /></div></div>
      <Card><Fields fields={s.fields} path={`${s.collection}.${item}`} /></Card>
    </>
  )
}
