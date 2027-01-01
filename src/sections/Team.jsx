import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import * as m from 'framer-motion/m'
import { siteContent } from '../data/siteContent'
import { EASE, Reveal } from '../lib/motion'
import { DroneMark } from '../components/Brand'
import Media from '../components/Media'
import PersonLinks from '../components/PersonLinks'
import SectionHead from '../components/SectionHead'

export default function Team() {
  const c = siteContent.team
  const [filter, setFilter] = useState(0)
  const shown = c.members.filter((x) => filter === 0 || x.groups.includes(c.filters[filter]))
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
          {shown.map((x, i) => (
            <m.li
              key={x.name}
              layout
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
              transition={{ duration: 0.6, delay: (i % 6) * 0.04, ease: EASE }}
              className="group flex flex-col"
            >
              <div className="relative aspect-[.84] overflow-hidden rounded-[20px] bg-stone dark:bg-[#e6ebf4]">
                {/* The space above the head is for the role */}
                <div className="absolute inset-x-0 top-[13%] bottom-0 origin-bottom mix-blend-multiply transition-transform duration-700 ease-air [mask-image:linear-gradient(transparent,#000_7%)] group-hover:scale-[1.05]"><Media src={x.image} alt={x.name} focus="50% 0%" tone="#e2e8f0" /></div>
                {x.badge !== 'Member' && (
                  <p className={`absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-full py-1 text-[12px] leading-[1.35] font-semibold shadow-[0_6px_16px_-8px_rgb(4_8_25/.5)] ${/^(co-?)?\s*team lead/i.test(x.badge) ? 'bg-[#040819] pr-2.5 pl-2 text-white' : 'bg-white px-2.5 text-[#1f5b63]'}`}>
                    {/^(co-?)?\s*team lead/i.test(x.badge) && <DroneMark weight={11} className="h-3 w-3 text-[#5fb4bd]" />}{x.badge}
                  </p>
                )}
              </div>
              <h3 className="mt-3.5 text-[15px] leading-snug font-semibold">{x.name}</h3>
              <p className="mt-1 text-[13px] leading-[1.45] text-muted">{x.team}</p>
              <p className="mt-0.5 text-[13px] leading-[1.45] text-muted">{x.department}</p>
              <PersonLinks {...x} />
            </m.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}
