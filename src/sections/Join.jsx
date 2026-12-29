import { useContext } from 'react'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { PageContext, SmartLink } from '../lib/ui'
import { ArrowRight } from '../components/Icons'

export default function Join() {
  const c = siteContent.join
  const onPage = useContext(PageContext)
  return (
    <section id="join" className="shell pb-28 md:pb-40">
      <div className="grid gap-12 rounded-[26px] bg-stone p-7 md:grid-cols-2 md:gap-14 md:p-[52px]">
        <div className="md:sticky md:top-28 md:self-start">
          <Reveal as="p" className="text-[15px] font-semibold text-muted">{c.label}</Reveal>
          <Reveal as={onPage ? 'h1' : 'h2'} delay={0.04} className="display mt-3 text-[clamp(38px,4.2vw,68px)] text-balance">{c.title}</Reveal>
          <Reveal as="p" delay={0.08} amount={0.1} className="mt-6 text-[clamp(16px,1.15vw,18px)] leading-[1.75] text-muted">{c.text}</Reveal>
          <Reveal delay={0.12} className="mt-8"><SmartLink href={c.apply.href} className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[15px] font-semibold text-on-ink transition-transform duration-300 ease-air hover:scale-[1.02]">{c.apply.label} <ArrowRight /></SmartLink></Reveal>
        </div>
        <div>
          <Reveal as="h3" className="text-[clamp(20px,1.8vw,26px)] leading-[1.3] font-semibold tracking-[-.02em] text-balance">{c.positionsTitle}</Reveal>
          <Reveal as="p" className="mt-2 text-[15px] text-muted">{c.positionsNote}</Reveal>
          <ul className="mt-6">
            {c.positions.map((p) => (
              <Reveal as="li" key={p.name} className="border-t border-line py-5">
                <p className="flex items-baseline justify-between gap-4 text-[17px] font-semibold">{p.name}<span className="shrink-0 text-[13px] text-accent">{p.open ? 'Open' : 'Closed'}</span></p>
                <p className="mt-1 text-[15px] leading-[1.5] text-muted">{p.description}</p>
                {onPage && p.requirements?.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-[1.5] marker:text-accent">{p.requirements.map((r) => <li key={r}>{r}</li>)}</ul>}
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">
                  {p.skills.map((s) => <li key={s} className="rounded-full border border-line px-3 py-1 text-[13px] font-medium">{s}</li>)}
                </ul>
              </Reveal>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-16 md:mt-24">
        <Reveal as="h3" className="display text-[clamp(34px,3.6vw,60px)]">{c.reasonsTitle}</Reveal>
        <Reveal as="p" delay={0.06} className="mt-4 max-w-[36em] text-[clamp(16px,1.3vw,19px)] leading-[1.6] text-muted">{c.reasonsNote}</Reveal>
        <dl className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {c.reasons.map((r, i) => (
            <Reveal key={r.title} delay={(i % 3) * 0.06}>
              <dt className="text-[18px] font-semibold tracking-[-.01em]">{r.title}</dt>
              <dd className="mt-1.5 max-w-[32em] text-[15px] leading-[1.6] text-muted">{r.description}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  )
}
