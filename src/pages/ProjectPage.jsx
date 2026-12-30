import { useRef } from 'react'
import { useParams } from 'react-router'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import Media from '../components/Media'
import ProjectCards from '../components/ProjectCards'
import ReadingProgress from '../components/ReadingProgress'
import VideoPlayer from '../components/VideoPlayer'
import { ArrowUp } from '../components/Icons'
import Page from './Page'
import NotFound from './NotFound'

const head = 'display text-[clamp(36px,4.200vw,68px)] text-balance'

export default function ProjectPage() {
  const { slug } = useParams()
  const items = siteContent.projects.items
  const p = items.find((x) => x.href === `/projects/${slug}`)
  const article = useRef(null)
  if (!p) return <NotFound />
  const specs = Object.entries(p.specs)
  const gallery = p.gallery.filter(Boolean)
  const documents = p.documents.filter((d) => d.url)
  const others = items.filter((x) => x !== p).slice(0, 3)

  return (
    <Page key={p.href} title={p.name} description={p.description} className="">
      <ReadingProgress target={article} />
      <article ref={article}>
        <header className="relative h-[clamp(480px,86svh,900px)] overflow-hidden rounded-b-[clamp(28px,4vw,64px)] text-cream">
          <Media src={p.image} focus={p.focus} tint={p.tint} alt="" eager style={{ animation: 'kenburns 16s ease-in-out infinite alternate' }} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#040819]/45 via-[#040819]/15 to-[#040819]/75" />
          <div className="shell absolute inset-x-0 bottom-[clamp(36px,7vh,84px)]">
            <h1 className="display text-[clamp(56px,10vw,168px)] leading-[.98]!">{p.name}</h1>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
              <p className="max-w-[34em] text-[clamp(17px,1.4vw,21px)] leading-[1.5] font-medium">{p.description}</p>
              <p className="text-[16px] font-semibold">{[p.status, p.year].filter(Boolean).join(', ')}</p>
            </div>
          </div>
        </header>

        {p.about && <Reveal as="p" className="shell pt-20 text-[clamp(21px,2.300vw,34px)] leading-[1.45] font-medium tracking-[-.015em] md:pt-32">{p.about}</Reveal>}

        <section className="shell pt-16 md:pt-24" aria-label="Video"><Reveal amount={0.1}><VideoPlayer {...p.video} poster={p.video.poster || p.image} tint={p.tint} /></Reveal></section>

        {specs.length > 0 && (
          <section className="shell pt-24 md:pt-36">
            <Reveal as="h2" className={head}>Technical specs</Reveal>
            <dl className="mt-9 grid gap-3 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
              {specs.map(([label, value], i) => (
                <Reveal key={label} delay={(i % 3) * 0.05} amount={0.1} className="rounded-[20px] bg-stone px-6 py-5">
                  <dt className="text-[14px] text-muted">{label}</dt>
                  <dd className="mt-1.5 text-[19px] leading-snug font-semibold tracking-[-.01em]">{value}</dd>
                </Reveal>
              ))}
            </dl>
          </section>
        )}

        {p.systems.length > 0 && (
          <section className="shell pt-24 md:pt-36">
            <Reveal as="h2" className={head}>Inside the aircraft</Reveal>
            <div className="mt-12 space-y-20 md:mt-16 md:space-y-28">
              {p.systems.map((s, i) => (
                <div key={s.title} className={`grid items-center gap-8 md:gap-14 ${s.image ? 'md:grid-cols-2' : ''}`}>
                  {s.image && <Reveal amount={0.15} className={`overflow-hidden rounded-[26px] bg-stone ${i % 2 ? 'md:order-2' : ''}`}><Media src={s.image} alt={s.title} className="h-auto! max-h-[560px] object-contain!" /></Reveal>}
                  <Reveal delay={0.06} amount={0.1}>
                    <h3 className="text-[clamp(25px,2.500vw,38px)] leading-[1.18] font-semibold tracking-[-.03em] text-balance">{s.title}</h3>
                    {s.text && <p className="mt-5 max-w-[44em] text-[16px] leading-[1.7] text-muted">{s.text}</p>}
                    {s.points.length > 0 && <Points items={s.points} wide={!s.image} />}
                  </Reveal>
                </div>
              ))}
            </div>
          </section>
        )}

        {p.test_data.length > 0 && (
          <section id="test-data" className="shell pt-24 md:pt-36">
            <Reveal as="h2" className={head}>Flight test data</Reveal>
            <Reveal as="p" delay={0.06} className="mt-5 max-w-[42em] text-[clamp(16px,1.2vw,18px)] leading-[1.65] text-muted">Telemetry recorded on board during {p.name}’s autonomous test flights.</Reveal>
            <div className="mt-10 gap-3 md:mt-14 lg:columns-2">
              {p.test_data.map((t) => (
                <Reveal key={t.title} amount={0.1} className="mb-3 break-inside-avoid rounded-[26px] bg-stone p-3">
                  {t.image && <a href={t.image} target="_blank" rel="noreferrer" aria-label={`${t.title}: open the graph full size`} className="block overflow-hidden rounded-[18px] bg-white"><Media src={t.image} alt={`Graph: ${t.title}`} className="h-auto! object-contain!" /></a>}
                  <div className="px-4 pt-5 pb-5 md:px-5">
                    <h3 className="text-[22px] leading-snug font-semibold tracking-[-.02em]">{t.title}</h3>
                    <p className="mt-3 text-[15px] leading-[1.65] text-muted">{t.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        {gallery.length > 0 && (
          <section className="shell pt-24 md:pt-36">
            <Reveal as="h2" className={head}>Gallery</Reveal>
            <ul className="mt-9 gap-3 sm:columns-2 md:mt-12 lg:columns-3">
              {gallery.map((src, i) => <Reveal as="li" key={src} amount={0.05} className="mb-3 break-inside-avoid overflow-hidden rounded-[20px] bg-stone"><Media src={src} alt={`${p.name}, photo ${i + 1}`} className="h-auto!" /></Reveal>)}
            </ul>
          </section>
        )}

        {documents.length > 0 && (
          <section className="shell pt-24 md:pt-36">
            <Reveal as="h2" className={head}>Documentation</Reveal>
            <ul className="mt-9 grid gap-3 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
              {documents.map((d) => (
                <li key={d.label}><a href={d.url} target="_blank" rel="noreferrer" className="group flex h-full items-end justify-between gap-5 rounded-[20px] bg-stone px-6 pt-12 pb-6 text-[19px] leading-snug font-semibold tracking-[-.01em] transition-colors duration-300 hover:bg-mist">{d.label}<ArrowUp /></a></li>
              ))}
            </ul>
          </section>
        )}
      </article>

      {others.length > 0 && (
        <section className="shell pt-24 pb-28 md:pt-40 md:pb-40">
          <Reveal as="h2" className={head}>More projects</Reveal>
          <Reveal amount={0.1} className="mt-9 md:mt-12"><ProjectCards items={others} /></Reveal>
        </section>
      )}
    </Page>
  )
}

/* "Label: text" points show their label in bold */
function Points({ items, wide }) {
  return (
    <ul className={`mt-6 grid gap-x-10 gap-y-3 text-[16px] leading-[1.55] ${wide ? 'sm:grid-cols-2 lg:grid-cols-3' : ''}`}>
      {items.map((t) => {
        const [, label, rest] = /^([^:]{3,40}): (.+)$/s.exec(t) ?? []
        return <li key={t} className="flex gap-3"><span aria-hidden="true" className="mt-[.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /><span>{label && wide ? <><strong className="block font-semibold">{label}</strong><span className="text-muted">{rest}</span></> : t}</span></li>
      })}
    </ul>
  )
}
