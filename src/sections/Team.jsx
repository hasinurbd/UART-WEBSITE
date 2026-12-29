import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { siteContent } from '../data/siteContent'
import { EASE, Reveal } from '../lib/motion'
import Media from '../components/Media'
import PersonLinks from '../components/PersonLinks'
import SectionHead from '../components/SectionHead'

export default function Team() {
  const c = siteContent.team
  const [filter, setFilter] = useState(0)
  const shown = c.members.filter((m) => filter === 0 || m.groups.includes(c.filters[filter]))
  return (
    <section id="team" className="shell pb-28 md:pb-40">
      <SectionHead title={c.title} text={c.text} />
      <Reveal delay={0.1} className="-mx-5 mt-9 overflow-x-auto px-5 [scrollbar-width:none]">
        <div className="mx-auto flex w-max gap-1 rounded-full border border-line bg-stone p-1" role="group" aria-label="Filter the team">
          {c.filters.map((f, i) => (
            <button key={f} type="button" aria-pressed={filter === i} onClick={() => setFilter(i)} className={`h-9 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap transition-colors duration-300 ${filter === i ? 'bg-ink text-on-ink' : 'text-muted hover:text-ink'}`}>{f}</button>
          ))}
        </div>
      </Reveal>
      <p role="status" className="sr-only">{shown.length} people</p>
      <ul className="mt-9 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        <AnimatePresence mode="popLayout">
          {shown.map((m, i) => (
            <motion.li
              key={m.name}
              layout
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
              transition={{ duration: 0.6, delay: (i % 6) * 0.04, ease: EASE }}
              className="group flex flex-col"
            >
              <div className="relative aspect-[.95] overflow-hidden rounded-[20px] bg-stone dark:bg-[#e6ebf4]">
                <div className="h-full transition-transform duration-700 ease-air group-hover:scale-[1.05]"><Media src={m.image} alt={m.name} focus="50% 0%" tone="#e2e8f0" className="mix-blend-multiply" /></div>
              </div>
              <h3 className="mt-3.5 text-[15px] leading-snug font-semibold">{m.name}</h3>
              {m.badge !== 'Member' && <p className="mt-0.5 text-[13px] font-semibold text-accent">{m.badge}</p>}
              <p className="mt-1 text-[13px] leading-[1.45] text-muted">{m.team}</p>
              <p className="mt-0.5 text-[13px] leading-[1.45] text-muted">{m.department}</p>
              <PersonLinks {...m} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
