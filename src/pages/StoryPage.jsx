import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams } from 'react-router'
import { siteContent } from '../data/siteContent'
import { headings, Markdown } from '../lib/markdown'
import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import Media from '../components/Media'
import ReadingProgress from '../components/ReadingProgress'
import StoryGrid from '../components/StoryGrid'
import VideoPlayer from '../components/VideoPlayer'
import { ArrowRight, Share } from '../components/Icons'
import Page from './Page'
import NotFound from './NotFound'

const LISTS = { blog: { back: 'All articles', more: 'Keep reading' }, news: { back: 'All news', more: 'More news' } }

/** One article or news entry, at its own address. */
export default function StoryPage({ kind }) {
  const { slug } = useParams()
  const items = siteContent[kind].items
  const at = items.findIndex((x) => x.href === `/${kind}/${slug}`)
  if (at < 0) return <NotFound />
  // The next three, wrapping round to the newest
  const more = Array.from({ length: Math.min(4, items.length - 1) }, (_, i) => items[(at + 1 + i) % items.length])
  return <Story key={items[at].href} {...{ kind, more }} story={items[at]} />
}

function Story({ kind, story: s, more }) {
  const article = useRef(null)
  const toc = useMemo(() => headings(s.body), [s.body])
  const [here, setHere] = useState(null)

  // Marks the part being read in the contents list
  useEffect(() => {
    if (toc.length < 3) return
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setHere(e.target.id)), { rootMargin: '-15% 0px -70%' })
    toc.forEach((h) => { const el = document.getElementById(h.id); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [toc])

  const people = s.people ?? []
  const short = s.body.length < 900
  return (
    <Page title={s.title} description={s.excerpt || s.body.slice(0, 160)}>
      <ReadingProgress target={article} />
      <article ref={article} className="shell">
        <header className="mx-auto max-w-[900px] text-center">
          <SmartLink href={`/${kind}`} className="inline-block py-2 text-[15px] font-semibold text-accent underline-offset-4 hover:underline">{LISTS[kind].back}</SmartLink>
          <h1 className="display mx-auto mt-3 text-[clamp(36px,5.200vw,80px)] leading-[1.06]! text-balance">{s.title}</h1>
          {s.excerpt && <p className="mx-auto mt-6 max-w-[38em] text-[clamp(17px,1.4vw,20px)] leading-[1.6] text-balance text-muted">{s.excerpt}</p>}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-[15px] font-medium">
            {people.length > 0 && <span className="flex -space-x-2.5">{people.filter((x) => x.image).map((x) => <span key={x.name} className="h-9 w-9 overflow-hidden rounded-full border-2 border-page bg-stone"><Media src={x.image} focus="50% 0%" className="origin-[50%_14%] scale-[1.9]" /></span>)}</span>}
            <span>{people.length ? new Intl.ListFormat('en').format(people.map((x) => x.name)) : s.author && `By ${s.author}`}</span>
            <span className="text-muted">{[s.category, s.note].filter(Boolean).join(', ')}</span>
            <ShareButton title={s.title} />
          </div>
        </header>

        {s.image && (
          <Reveal amount={0.05} className={`mx-auto mt-10 overflow-hidden rounded-[26px] bg-stone md:mt-14 ${short ? 'max-w-[760px]' : ''}`}>
            <Media src={s.image} alt="" eager className={`h-auto! ${short ? '' : 'max-h-[78vh] object-cover'}`} />
          </Reveal>
        )}

        <div className={`mx-auto mt-10 md:mt-16 ${toc.length >= 3 ? 'grid max-w-[1040px] gap-14 lg:grid-cols-[240px_minmax(0,1fr)]' : 'max-w-[720px]'}`}>
          {toc.length >= 3 && (
            <nav aria-label="In this article" className="hidden self-start lg:sticky lg:top-28 lg:block">
              <ul className="space-y-2.5 text-[14px] leading-[1.4]">
                {toc.map((h) => <li key={h.id}><SmartLink href={`#${h.id}`} aria-current={here === h.id ? 'location' : undefined} className={`block transition-colors ${here === h.id ? 'font-semibold text-ink' : 'text-muted hover:text-ink'}`}>{h.text}</SmartLink></li>)}
              </ul>
            </nav>
          )}
          <div className="max-w-[720px] text-[clamp(17px,1.25vw,18.500px)] leading-[1.78] wrap-break-word">
            <Markdown>{s.body}</Markdown>
            {s.video?.url && <VideoPlayer {...s.video} poster={s.video.poster || s.image} className="mt-10" />}
            {people.length > 0 && (
              <section className="mt-16 rounded-[26px] bg-stone p-7" aria-labelledby="authors">
                <h2 id="authors" className="text-[20px] font-semibold tracking-[-.02em]">Written by</h2>
                <ul className="mt-5 grid gap-5 sm:grid-cols-3">
                  {people.map((x) => (
                    <li key={x.name} className="flex items-center gap-3 sm:block">
                      <span className="block h-16 w-16 shrink-0 overflow-hidden rounded-[16px] bg-[#e6ebf4]"><Media src={x.image} alt="" focus="50% 0%" className="origin-[50%_14%] scale-[1.7]" /></span>
                      <span><span className="block text-[15px] leading-snug font-semibold sm:mt-3">{x.name}</span>{x.team && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{x.team}</span>}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section className="shell pt-24 pb-28 md:pt-36 md:pb-40">
          <div className="flex items-end justify-between gap-6">
            <h2 className="display text-[clamp(34px,3.800vw,60px)]">{LISTS[kind].more}</h2>
            <SmartLink href={`/${kind}`} className="mb-2 inline-flex items-center gap-1.5 text-[15px] font-semibold whitespace-nowrap underline-offset-4 hover:underline">{LISTS[kind].back} <ArrowRight /></SmartLink>
          </div>
          <StoryGrid items={more} className="mt-9" />
        </section>
      )}
    </Page>
  )
}

function ShareButton({ title }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = window.location.href.split('#')[0]
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) return await navigator.share({ title, url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch { /* cancelled */ }
  }
  return <button type="button" onClick={share} className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-4 text-[14px] font-semibold transition-colors hover:bg-stone"><Share className="h-4 w-4" /><span role="status">{copied ? 'Link copied' : 'Share'}</span></button>
}
