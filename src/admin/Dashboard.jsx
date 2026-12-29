import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from '../components/Icons'
import { SCREENS } from './schema'
import { getIn, useStore } from './store'
import { MESSAGE, titleOf } from './Inbox'
import { ago, bytes, Card, Notice, useLoad } from './ui'

export default function Dashboard() {
  const { call, content, session } = useStore()
  const [data, error] = useLoad(() => call('/overview'))
  const todo = useMemo(() => gaps(content), [content])
  const hour = new Date().getHours()
  if (error) return <Notice>{error}</Notice>
  if (!data) return null

  const days = lastDays(data.visits, data.today, 30)
  const visits = days.reduce((n, d) => n + d.count, 0)
  const tiles = [
    { label: 'Unread messages', value: data.unread, to: '/admin/inbox' },
    { label: 'Page views, last 30 days', value: visits.toLocaleString('en') },
    { label: 'Articles and news', value: content.blog_section.posts.length + content.news_and_blog.length, to: '/admin/blog' },
    { label: 'Uploaded files', value: data.uploads.count, note: data.uploads.count ? bytes(data.uploads.bytes) : '', to: '/admin/media' },
  ]
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-2">
        <div>
          <h1 className="display text-[clamp(34px,4vw,52px)]">Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, {session.user.name.split(' ')[0]}</h1>
          <p className="mt-2 text-[15px] text-muted">{data.saved ? `Last published ${ago(data.saved.at)} by ${data.saved.by}` : 'Nothing has been changed since the website was set up'}</p>
        </div>
        <ul className="flex flex-wrap gap-2">
          {[['Write an article', 'blog'], ['Add news', 'news'], ['Add a member', 'team']].map(([label, id]) => <li key={id}><Link to={`/admin/${id}/new`} className="inline-flex h-10 items-center rounded-full bg-stone px-5 text-[14px] font-semibold transition hover:bg-mist">{label}</Link></li>)}
        </ul>
      </div>

      <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((t) => {
          const inner = <><span className="display block text-[42px] leading-none!">{t.value}</span><span className="mt-3 block text-[14px] leading-snug text-muted">{t.label}{t.note && `, ${t.note}`}</span></>
          const box = 'block h-full rounded-[22px] border border-line bg-panel p-5 md:p-6'
          return <li key={t.label}>{t.to ? <Link to={t.to} className={`${box} transition-colors hover:bg-stone`}>{inner}</Link> : <div className={box}>{inner}</div>}</li>
        })}
      </ul>

      <div className="grid items-start gap-5 xl:grid-cols-[1.7fr_1fr]">
        <Card title="Page views"><Visits days={days} /></Card>
        <Card title="Most viewed pages"><TopPages days={days} content={content} /></Card>
        <Card title="Latest messages" aside={<Link to="/admin/inbox" className="inline-flex items-center gap-1.5 text-[14px] font-semibold">Inbox <ArrowRight /></Link>}>
          {data.messages.length ? (
            <ul className="-mx-3">
              {data.messages.map((m) => (
                <li key={m.id}><Link to={`/admin/inbox/${m.id}`} className="flex items-center gap-4 rounded-[14px] px-3 py-3 hover:bg-stone">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${m.read ? 'bg-transparent' : 'bg-accent'}`} />
                  <span className="min-w-0 flex-1"><span className={`block truncate text-[15px] ${m.read ? 'font-medium' : 'font-semibold'}`}>{titleOf(m)}{!m.read && <span className="sr-only"> (unread)</span>}</span><span className="block truncate text-[13px] text-muted">{m.fields.message}</span></span>
                  <span className="shrink-0 text-right text-[13px] text-muted">{MESSAGE[m.type].one}<br />{ago(m.at)}</span>
                </Link></li>
              ))}
            </ul>
          ) : <p className="text-[15px] leading-[1.6] text-muted">Messages from the contact, join and sponsor forms will appear here.</p>}
        </Card>
        <Card title="Still missing">
          {todo.length ? <ul className="-mx-3">{todo.map((t) => <li key={t.text}><Link to={t.to} className="group flex items-center justify-between gap-4 rounded-[14px] px-3 py-2.5 text-[15px] font-medium hover:bg-stone">{t.text}<ArrowRight /></Link></li>)}</ul> : <p className="text-[15px] text-muted">Every picture, video and link is filled in.</p>}
        </Card>
      </div>
    </div>
  )
}

/** Empty fields that leave a visible hole on the website. */
function gaps(c) {
  const found = []
  for (const s of SCREENS.filter((x) => x.collection)) {
    const key = s.fields.find((f) => f.type === 'image')?.key
    getIn(c, s.collection).forEach((x, i) => {
      const name = x[s.title] || `${s.label} entry ${i + 1}`
      const to = `/admin/${s.id}/${i}`
      if (key && !x[key]) found.push({ text: `${name}: picture`, to })
      if (s.id === 'projects' && !x.video.url) found.push({ text: `${name}: video`, to })
      if ((s.id === 'team' || s.id === 'advisors') && (!x.email || !x.linkedin)) found.push({ text: `${name}: ${[!x.email && 'email', !x.linkedin && 'LinkedIn'].filter(Boolean).join(' and ')}`, to })
      if (s.id === 'blog' && !x.body) found.push({ text: `${name}: article text`, to })
    })
  }
  if (!Array.isArray(c.hero_section.hero_image) ? !c.hero_section.hero_image : !c.hero_section.hero_image.length) found.push({ text: 'Home page: opening video or picture', to: '/admin/home' })
  c.sponsors_section.sponsors.forEach((s) => !s.logo && found.push({ text: `${s.name || 'Sponsor'}: logo`, to: '/admin/sponsors' }))
  return found.slice(0, 12)
}

function lastDays(visits, today, n) {
  const end = new Date(`${today}T00:00Z`)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(end - (n - 1 - i) * 864e5)
    const pages = visits[d.toISOString().slice(0, 10)] ?? {}
    return { key: +d, label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }), pages, count: Object.values(pages).reduce((a, b) => a + b, 0) }
  })
}

/** Rounds up to 1, 2 or 5 times a power of ten, so that the scale has clean steps. */
function niceMax(n) {
  if (n <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(n))
  return [1, 2, 4, 5, 10].map((m) => m * p).find((m) => m >= n)
}

function Visits({ days }) {
  const [at, setAt] = useState(null)
  const top = niceMax(Math.max(...days.map((d) => d.count)))
  const on = at === null ? null : days[at]
  if (!days.some((d) => d.count)) return <p className="text-[15px] leading-[1.6] text-muted">Views are counted from now on, without cookies and without storing who visited. The first ones will show up here.</p>
  return (
    <>
      <div className="relative grid grid-cols-[auto_1fr] gap-x-3" onPointerLeave={() => setAt(null)}>
        <div aria-hidden="true" className="relative h-[210px] text-right text-[12px] text-muted tabular-nums">
          <span className="invisible">{top.toLocaleString('en')}</span>
          {[1, 0.5, 0].map((f) => <span key={f} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - f) * 100}%` }}>{(top * f).toLocaleString('en')}</span>)}
        </div>
        <div className="relative h-[210px]">
          {[0, 50, 100].map((y) => <span key={y} aria-hidden="true" className="absolute inset-x-0 h-px bg-line" style={{ top: `${y}%` }} />)}
          <ul className="absolute inset-0 flex">
            {days.map((d, i) => (
              <li key={d.key} tabIndex={0} aria-label={`${d.label}: ${d.count} views`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="relative flex h-full flex-1 items-end px-px outline-none">
                <span className={`w-full rounded-t-[4px] bg-accent transition-opacity ${at !== null && at !== i ? 'opacity-45' : ''}`} style={{ height: `${(d.count / top) * 100}%`, minHeight: d.count ? 3 : 0 }} />
              </li>
            ))}
          </ul>
          {on && <div role="presentation" className="pointer-events-none absolute -top-1 z-10 -translate-x-1/2 -translate-y-full rounded-[12px] bg-ink px-3 py-2 text-[13px] whitespace-nowrap text-on-ink shadow-lg" style={{ left: `clamp(56px, ${((at + 0.5) / days.length) * 100}%, calc(100% - 56px))` }}><strong className="font-semibold">{on.count.toLocaleString('en')} {on.count === 1 ? 'view' : 'views'}</strong><span className="block opacity-75">{on.label}</span></div>}
        </div>
        <div aria-hidden="true" className="col-start-2 mt-2 flex justify-between text-[12px] text-muted"><span>{days[0].label}</span><span>{days[Math.floor(days.length / 2)].label}</span><span>Today</span></div>
      </div>
      <details className="mt-4 text-[14px]"><summary className="cursor-pointer font-semibold text-muted">Show as a table</summary>
        <table className="mt-3 w-full max-w-[320px]"><thead className="text-left text-[13px] text-muted"><tr><th className="py-1 font-medium">Day</th><th className="py-1 text-right font-medium">Views</th></tr></thead><tbody>{[...days].reverse().filter((d) => d.count).map((d) => <tr key={d.key} className="border-t border-line"><td className="py-1.5">{d.label}</td><td className="py-1.5 text-right tabular-nums">{d.count}</td></tr>)}</tbody></table>
      </details>
    </>
  )
}

function TopPages({ days, content }) {
  const totals = {}
  for (const d of days) for (const [page, n] of Object.entries(d.pages)) totals[page] = (totals[page] ?? 0) + n
  const names = { '/': 'Home page', '/gallery': content.gallery_section.title }
  content.navigation.primary_links.forEach((l) => { names[l.href] = l.label })
  for (const s of SCREENS.filter((x) => x.collection && !x.anchor)) getIn(content, s.collection).forEach((x) => { names[`${s.view}/${x.slug}`] = x[s.title] })
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 7)
  if (!top.length) return <p className="text-[15px] text-muted">No views yet.</p>
  return (
    <ol className="space-y-3.5">
      {top.map(([page, n]) => (
        <li key={page}>
          <a href={page} target="_blank" rel="noreferrer" className="flex justify-between gap-4 text-[14px] font-medium underline-offset-4 hover:underline"><span className="truncate">{names[page] ?? page}</span><span className="tabular-nums">{n.toLocaleString('en')}</span></a>
          <span aria-hidden="true" className="mt-1.5 block h-1.5 rounded-full bg-stone"><span className="block h-full rounded-full bg-accent" style={{ width: `${(n / top[0][1]) * 100}%` }} /></span>
        </li>
      ))}
    </ol>
  )
}
