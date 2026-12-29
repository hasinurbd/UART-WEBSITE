import { useState } from 'react'
import { siteContent } from '../data/siteContent'
import SectionHead from '../components/SectionHead'
import StoryGrid from '../components/StoryGrid'
import Page from './Page'

/** Every article or news entry, filtered by category. */
export default function StoriesPage({ kind }) {
  const c = siteContent[kind]
  const [filter, setFilter] = useState('All')
  const categories = ['All', ...new Set(c.items.map((x) => x.category).filter(Boolean))]
  const shown = c.items.filter((x) => filter === 'All' || x.category === filter)
  return (
    <Page title={c.title} description={c.text}>
      <div className="shell pb-28 md:pb-40">
        <SectionHead title={c.title} text={c.text} />
        {categories.length > 2 && (
          <div className="-mx-5 mt-9 overflow-x-auto px-5 [scrollbar-width:none]">
            <div className="mx-auto flex w-max gap-1 rounded-full border border-line bg-stone p-1" role="group" aria-label="Filter by topic">
              {categories.map((f) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`h-9 rounded-full px-4 text-[14px] font-semibold whitespace-nowrap transition-colors duration-300 ${filter === f ? 'bg-ink text-on-ink' : 'text-muted hover:text-ink'}`}>{f}</button>)}
            </div>
          </div>
        )}
        <p role="status" className="sr-only">{shown.length} entries</p>
        <StoryGrid key={filter} items={shown} columns="lg:grid-cols-3" className="mt-10 md:mt-12" />
      </div>
    </Page>
  )
}
