import { useMemo, useRef, useState } from 'react'
import { searchIndex } from '../data/siteContent'
import { SmartLink } from '../lib/ui'
import Dialog from './Dialog'
import { ArrowRight, Close, Search } from './Icons'

const plain = (s = '') => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
const INDEX = searchIndex.map((item) => ({ ...item, inTitle: plain(item.title), inAll: plain(`${item.title} ${item.text} ${item.more ?? ''} ${item.group}`) }))
const STARTERS = INDEX.filter((i) => i.group === 'Projects' || i.group === 'Pages').slice(0, 8)

function find(query) {
  const words = plain(query).split(/\s+/).filter(Boolean)
  if (!words.length) return STARTERS
  return INDEX
    .filter((i) => words.every((w) => i.inAll.includes(w)))
    .map((i) => [i, words.reduce((n, w) => n + (i.inTitle.startsWith(w) ? 3 : i.inTitle.includes(w) ? 2 : 0), 0)])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([i]) => i)
}

export default function SearchModal({ open, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="search-label" className="w-full max-w-[640px] self-start overflow-hidden rounded-[28px] bg-panel shadow-2xl sm:mt-[10vh]">
      <SearchPanel onClose={onClose} />
    </Dialog>
  )
}

function SearchPanel({ onClose }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const list = useRef(null)
  const results = useMemo(() => find(query), [query])

  const move = (step) => {
    const next = (active + step + results.length) % results.length
    setActive(next)
    list.current?.children[next]?.scrollIntoView({ block: 'nearest' })
  }
  const onKeyDown = (e) => {
    if (!results.length) return
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1) }
    if (e.key === 'ArrowUp') { e.preventDefault(); move(-1) }
    if (e.key === 'Enter') { e.preventDefault(); list.current?.children[active]?.firstElementChild.click() }
  }

  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-6 py-4">
        <Search className="h-5 w-5 shrink-0 text-muted" />
        <label id="search-label" htmlFor="search" className="sr-only">Search the site</label>
        <input
          id="search"
          type="search"
          data-autofocus
          autoComplete="off"
          enterKeyHint="go"
          placeholder="Search projects, news, people"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setActive(0) }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={results.length ? `result-${active}` : undefined}
          className="min-w-0 flex-1 bg-transparent py-1 text-[18px] outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        <button type="button" onClick={onClose} aria-label="Close search" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-stone transition hover:rotate-90"><Close className="h-4 w-4" /></button>
      </div>
      <ul ref={list} id="search-results" role="listbox" aria-label="Results" className="max-h-[min(460px,60vh)] overflow-y-auto p-2">
        {results.map((r, i) => (
          <li key={`${r.group}${r.title}`} id={`result-${i}`} role="option" aria-selected={i === active} onPointerMove={() => setActive(i)}>
            <SmartLink href={r.href} onClick={onClose} tabIndex={-1} className={`group flex w-full items-center gap-4 rounded-[16px] px-4 py-3 text-left ${i === active ? 'bg-stone' : ''}`}>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold">{r.title}</span>
                {r.text && <span className="mt-0.5 block truncate text-[14px] text-muted">{r.text}</span>}
              </span>
              <span className="shrink-0 text-[13px] text-muted">{r.group}</span>
              <ArrowRight />
            </SmartLink>
          </li>
        ))}
      </ul>
      <p role="status" className={results.length ? 'sr-only' : 'px-6 pt-2 pb-8 text-[15px] text-muted'}>
        {results.length ? `${results.length} results` : `Nothing matches “${query}”. Try a project name, a person, or a topic such as autonomy.`}
      </p>
    </>
  )
}
