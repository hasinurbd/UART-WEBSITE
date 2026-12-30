import { useContext } from 'react'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { PageContext, SmartLink } from '../lib/ui'
import CardIcon from '../components/CardIcon'
import Media from '../components/Media'
import { ArrowRight } from '../components/Icons'

export default function Sponsors() {
  const c = siteContent.sponsors
  // On the sponsor page every button leads to the form below; elsewhere it opens the dialog
  const onPage = useContext(PageContext)
  const cta = onPage ? '/sponsor#inquiry' : c.cta.href
  return (
    <section id="sponsors" className="shell pb-28 md:pb-40">
      {onPage && <Logos as="h1" className="mb-20 md:mb-28" />}

      <div className="grid gap-8 md:grid-cols-2 md:gap-14">
        <Reveal as="h2" className="display text-[clamp(38px,4.4vw,72px)] text-balance">{c.partnerTitle}</Reveal>
        <div>
          <Reveal as="p" className="text-[clamp(16px,1.2vw,18px)] leading-[1.7] text-muted">{c.partnerText}</Reveal>
          <dl className="mt-7">
            {c.benefits.map((b) => (
              <Reveal key={b.title} className="relative border-t border-line py-5 pl-14">
                <CardIcon title={b.title} className="absolute top-5 left-0 h-9 w-9 text-accent" />
                <dt className="text-[17px] font-semibold">{b.title}</dt>
                <dd className="mt-1 text-[15px] leading-[1.55] text-muted">{b.description}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </div>

      {/* The sponsor page goes on with the full packages instead */}
      {!(onPage && c.proposal) && <><ul className="mt-12 grid gap-3 md:mt-16 md:grid-cols-3">
        {c.tiers.map((t, i) => (
          <Reveal as="li" key={t.name} delay={i * 0.08} className={`flex flex-col rounded-[26px] p-7 md:p-8 ${t.badge ? 'bg-mist' : 'bg-stone'}`}>
            <h3 className="display flex flex-wrap items-center justify-between gap-2 text-[30px]">{t.name}{t.badge && <span className="rounded-full bg-ink px-3 py-1.5 font-sans text-[12px] leading-none font-semibold tracking-normal text-on-ink">{t.badge}</span>}</h3>
            <ul className="mt-6 mb-8 space-y-2.5 text-[16px] leading-[1.45]">
              {t.perks.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <SmartLink href={cta} className="mt-auto inline-flex items-center gap-1.5 self-start text-[15px] font-semibold underline-offset-4 hover:underline">Get started <ArrowRight /></SmartLink>
          </Reveal>
        ))}
      </ul>
      <Reveal className="mt-12 text-center">
        <p className="mx-auto max-w-[40em] text-[16px] leading-[1.7] text-balance text-muted">{c.contactNote}</p>
        <SmartLink href={cta} className="mt-6 inline-flex h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[15px] font-semibold text-on-ink transition-transform duration-300 ease-air hover:scale-[1.02]">{c.cta.label} <ArrowRight /></SmartLink>
      </Reveal></>}

      {/* The home page ends with everyone who supports the team */}
      {!onPage && <Logos as="h2" className="mt-20 md:mt-28" />}
    </section>
  )
}

/** The logos have white lettering, so this panel stays navy in both themes. */
function Logos({ as, className }) {
  const c = siteContent.sponsors
  return (
    <div id="our-sponsors" className={`scroll-mt-24 rounded-[26px] bg-[#040819] px-6 py-14 text-white md:px-14 md:py-20 dark:bg-panel ${className}`}>
      <Reveal as={as} className="display text-center text-[clamp(36px,4.4vw,72px)] text-balance">{c.title}</Reveal>
      <ul className="mt-12 grid grid-cols-2 items-center gap-x-6 gap-y-12 md:mt-16 md:grid-cols-4 md:gap-y-16">
        {c.logos.map((s, i) => (
          <Reveal as="li" key={s.name} delay={(i % 4) * 0.06} className="grid h-20 place-items-center">
            <Logo {...s} />
          </Reveal>
        ))}
      </ul>
    </div>
  )
}

function Logo({ name, logo, url }) {
  const mark = logo
    ? <Media src={logo} alt={name} className="h-auto! max-h-20 w-auto! max-w-[min(170px,100%)] object-contain!" />
    : <span className="text-[20px] font-semibold">{name}</span>
  return url ? <a href={url} target="_blank" rel="noreferrer" className="block transition-opacity hover:opacity-75">{mark}</a> : mark
}
