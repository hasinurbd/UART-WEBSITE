/* The sponsorship proposal on the sponsor page: packages, logo places, partners, contacts */
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import CardIcon from '../components/CardIcon'
import { Mail } from '../components/Icons'
import Media from '../components/Media'
import PersonLinks from '../components/PersonLinks'

const Head = ({ title, text }) => (
  <Reveal>
    <h2 className="display text-[clamp(38px,4.4vw,72px)] text-balance">{title}</h2>
    {text && <p className="mt-4 max-w-[42em] text-[clamp(16px,1.2vw,18px)] leading-[1.7] text-muted">{text}</p>}
  </Reveal>
)

export default function Proposal() {
  const c = siteContent.sponsors.proposal
  const { email } = siteContent.contact
  return (
    <div className="shell space-y-24 pb-28 md:space-y-36 md:pb-40">
      <section className="grid gap-6 md:grid-cols-2 md:gap-14">
        <Reveal as="h2" className="display text-[clamp(38px,4.4vw,72px)] text-balance">{c.title}</Reveal>
        <Reveal className="space-y-4 text-[clamp(16px,1.2vw,18px)] leading-[1.7] text-muted">{c.description.split('\n\n').map((p) => <p key={p}>{p}</p>)}</Reveal>
      </section>

      <section id="packages">
        <Head title={c.packages_title} />
        <ul className="mt-10 grid gap-3 md:mt-14 md:grid-cols-6">
          {c.packages.map((p, i) => (
            <Reveal as="li" key={p.name} amount={0.1} delay={(i % 3) * 0.07} className={`flex flex-col rounded-[26px] p-7 md:p-8 ${i < 2 ? 'bg-mist md:col-span-3' : 'bg-stone md:col-span-2'}`}>
              <h3 className={`display ${i < 2 ? 'text-[clamp(34px,3.600vw,54px)]' : 'text-[clamp(28px,2.400vw,36px)]'}`}>{p.name}</h3>
              <ul className="mt-7 mb-8 space-y-3 text-[15px] leading-[1.5]">
                {p.perks.map((x) => <li key={x} className="flex gap-3"><Tick />{x}</li>)}
              </ul>
              <a href={`mailto:${email}?subject=${encodeURIComponent(`${p.name} sponsorship`)}`} className={`mt-auto inline-flex h-11 items-center gap-2 self-start rounded-full px-5 text-[15px] font-semibold transition-transform duration-300 ease-air hover:scale-[1.02] ${i < 2 ? 'bg-ink text-on-ink' : 'border border-ink/20 bg-panel'}`}><Mail className="h-4 w-4" /> Email us<span className="sr-only"> about {p.name}</span></a>
            </Reveal>
          ))}
        </ul>
      </section>

      <section>
        <Head title={c.placements_title} text={c.placements_note} />
        <ul className="mt-10 grid grid-cols-2 gap-3 md:mt-14 lg:grid-cols-3">
          {c.placements.map((x, i) => (
            <Reveal as="li" key={x.title} amount={0.1} delay={(i % 3) * 0.07}>
              {/* Dark parts of the artwork need a light card in both themes */}
              <figure className="flex h-full flex-col rounded-[26px] bg-[#e6ecf5] p-5 text-[#040819] md:p-7">
                <Media src={x.image} alt="" className="my-auto aspect-[4/3] h-auto! object-contain!" />
                <figcaption className="mt-4 text-[15px] font-semibold md:text-[17px]">{x.title}</figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </section>

      <section>
        <Head title={c.partners_title} text={c.partners_text} />
        <ul className="mt-10 grid gap-3 md:mt-14 md:grid-cols-3">
          {c.partners.map((x, i) => (
            <Reveal as="li" key={x.title} delay={i * 0.07} className="rounded-[26px] bg-stone p-7 [--card:var(--color-stone)] md:p-8">
              <CardIcon title={x.title} className="h-11 w-11 text-accent" />
              <h3 className="mt-7 text-[20px] font-semibold tracking-[-.02em]">{x.title}</h3>
              <ul className="mt-4 space-y-2 text-[15px] leading-[1.55] text-muted">{x.points.map((p) => <li key={p}>{p}</li>)}</ul>
            </Reveal>
          ))}
        </ul>
      </section>

      {c.contacts.length > 0 && (
        <section>
          <Head title={c.contacts_title} />
          <ul className="mt-10 grid grid-cols-2 gap-x-3 gap-y-8 md:mt-14 md:grid-cols-4">
            {c.contacts.map((p, i) => (
              <Reveal as="li" key={p.name} delay={i * 0.07} className="flex flex-col">
                <div className="aspect-[4/5] overflow-hidden rounded-[20px] bg-stone"><Media src={p.image} alt={p.name} focus="50% 20%" /></div>
                <h3 className="mt-4 text-[17px] font-semibold">{p.name}</h3>
                <p className="mt-0.5 text-[15px] text-muted">{p.role}</p>
                <PersonLinks {...p} />
              </Reveal>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

const Tick = () => <svg viewBox="0 0 20 20" className="mt-[3px] h-4 w-4 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3.500 10.500 4.300 4.200 8.700-9.200" /></svg>
