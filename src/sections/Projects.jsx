import { useContext, useState } from 'react'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { PageContext } from '../lib/ui'
import ProjectCards from '../components/ProjectCards'

export default function Projects({ className = '' }) {
  const Title = useContext(PageContext) ? 'h1' : 'h2'
  const c = siteContent.projects
  const [filter, setFilter] = useState(0)
  const shown = filter === 0 ? c.items.slice(0, c.topCount) : c.items
  const rows = Array.from({ length: Math.ceil(shown.length / 3) }, (_, i) => shown.slice(i * 3, i * 3 + 3))

  return (
    <section id="projects" className={`shell pb-3 md:pb-5 ${className}`}>
      <Reveal>
        <p className="mb-3 text-[15px] font-semibold text-muted">{c.label}</p>
        <Title className="display text-[clamp(46px,6vw,108px)]">{c.title}</Title>
      </Reveal>
      <Reveal delay={0.08} className="mt-6 flex flex-col gap-7 md:mt-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="max-w-[34em] text-[clamp(16px,1.3vw,19px)] leading-[1.6] text-muted">{c.subtitle}</p>
          <dl className="mt-6 grid grid-cols-2 gap-x-9 gap-y-4 sm:flex sm:flex-wrap">
            {c.counters.map((n) => (
              <div key={n.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-[13px] text-muted first-letter:uppercase">{n.label}</dt>
                <dd className="display text-[34px] leading-none!">{n.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="flex shrink-0 gap-1 self-start rounded-full border border-line bg-stone p-1 md:self-auto" role="group" aria-label={c.title}>
          {c.filters.map((f, i) => (
            <button key={f} type="button" aria-pressed={filter === i} onClick={() => setFilter(i)} className={`h-9 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap transition-colors duration-300 ${filter === i ? 'bg-ink text-on-ink' : 'text-muted hover:text-ink'}`}>{f}</button>
          ))}
        </div>
      </Reveal>
      <Reveal delay={0.1} amount={0.1} className="mt-8 grid gap-3 md:mt-10 md:gap-5">
        {rows.map((row) => <ProjectCards key={row[0].href} items={row} />)}
      </Reveal>
    </section>
  )
}
