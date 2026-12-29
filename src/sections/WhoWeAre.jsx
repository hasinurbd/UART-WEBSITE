import Media from '../components/Media'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import Crossfade from '../components/Crossfade'
import { ArrowUp } from '../components/Icons'

export default function WhoWeAre() {
  const c = siteContent.whoWeAre
  return (
    <section id="who-we-are" className="shell grid gap-12 pb-28 md:grid-cols-2 md:gap-0 md:pb-44">
      <div className="md:pt-6 md:pr-16">
        <Reveal as="h2" className="display text-[clamp(44px,4.6vw,78px)] leading-[1.2]!">{c.title}</Reveal>
        <Reveal delay={0.08} amount={0.1} className="mt-6 max-w-[34em] space-y-4 text-[clamp(16px,1.15vw,18px)] leading-[1.75] text-muted">{c.paragraphs.map((p) => <p key={p}>{p}</p>)}</Reveal>
        <Reveal as="dl" delay={0.1} amount={0.1} className="mt-8 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {c.stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse justify-end">
              <dt className="mt-1.5 text-[13px] leading-snug text-muted">{s.label}</dt>
              <dd className="display text-[38px] leading-none!">{s.value}</dd>
            </div>
          ))}
        </Reveal>
        <Reveal as="ul" delay={0.14} amount={0.1} className="mt-7 grid gap-2">
          {c.highlights.map((h) => (
            <li key={h.title} className="rounded-[20px] border border-line bg-stone px-5 py-4">
              <p className="text-[17px] font-semibold tracking-[-.01em]">{h.title}</p>
              <p className="mt-1 text-[14px] leading-[1.5] text-muted">{h.description}</p>
            </li>
          ))}
        </Reveal>
        <Reveal delay={0.2} className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
          <SmartLink href={c.link.href} className="inline-flex items-center gap-2 border-b border-ink/30 pb-1.5 text-[14px] font-semibold transition-colors hover:border-ink">{c.link.label} <ArrowUp /></SmartLink>
          <SmartLink href={c.gallery.href} className="inline-flex items-center gap-2 border-b border-ink/30 pb-1.5 text-[14px] font-semibold transition-colors hover:border-ink">{c.gallery.label} <ArrowUp /></SmartLink>
        </Reveal>
      </div>
      <div>
        <Reveal amount={0.15} className="relative aspect-[3/2] w-full overflow-hidden rounded-[26px] bg-stone">
          <Crossfade items={c.photos} seconds={c.secondsPerPhoto} fade={1} />
        </Reveal>
        <ul className="mt-3 hidden grid-cols-2 gap-3 md:grid">
          {siteContent.gallery.items.slice(0, 2).map((g, i) => (
            <Reveal as="li" key={g.image} delay={0.08 * (i + 1)} amount={0.1} className="aspect-[4/3] overflow-hidden rounded-[20px] bg-stone">
              <SmartLink href={c.gallery.href} className="block h-full"><Media src={g.image} alt={g.caption} /></SmartLink>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
