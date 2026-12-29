/* The sponsorship proposal on the sponsor page: packages, logo places, partners, budget, contacts */
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import CardIcon from '../components/CardIcon'
import { ArrowRight } from '../components/Icons'
import Media from '../components/Media'
import PersonLinks from '../components/PersonLinks'

const Head = ({ title, text }) => (
  <Reveal>
    <h2 className="display text-[clamp(38px,4.4vw,72px)] text-balance">{title}</h2>
    {text && <p className="mt-4 max-w-[42em] text-[clamp(16px,1.2vw,18px)] leading-[1.7] text-muted">{text}</p>}
  </Reveal>
)

export default function Proposal({ onSelect }) {
  const c = siteContent.sponsors.proposal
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
              <h3 className="text-[17px] font-semibold">{p.name}</h3>
              <p className={`display mt-2 ${i < 2 ? 'text-[clamp(34px,3.600vw,54px)]' : 'text-[clamp(28px,2.400vw,36px)]'}`}>{p.price}</p>
              <p className="mt-1 text-[15px] text-muted">{p.price_usd}</p>
              <ul className="mt-7 mb-8 space-y-3 text-[15px] leading-[1.5]">
                {p.perks.map((x) => <li key={x} className="flex gap-3"><Tick />{x}</li>)}
              </ul>
              <SmartLink href="/sponsor#inquiry" onClick={() => onSelect(p.name)} aria-label={`Select ${p.name}`} className={`mt-auto inline-flex h-11 items-center gap-1.5 self-start rounded-full px-5 text-[15px] font-semibold transition-transform duration-300 ease-air hover:scale-[1.02] ${i < 2 ? 'bg-ink text-on-ink' : 'border border-ink/20 bg-panel'}`}>Select {p.name} <ArrowRight /></SmartLink>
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

      {c.show_budget && <Budget c={c} />}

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

const number = (text) => Number(String(text).replace(/[^\d.]/g, '')) || 0

function Budget({ c }) {
  const total = c.funding.reduce((sum, f) => sum + number(f.amount), 0) || 1
  const colors = ['bg-accent', 'bg-ink', 'bg-muted']
  return (
    <section>
      <Head title={c.budget_title} text={c.budget_note} />
      <div className="mt-10 grid items-start gap-x-14 gap-y-12 md:mt-14 lg:grid-cols-2">
        {c.budgets.map((b) => (
          <Reveal key={b.title} amount={0.1}>
            <table className="w-full text-left text-[15px] tabular-nums">
              <caption className="pb-4 text-left text-[20px] font-semibold tracking-[-.02em]">{b.title}</caption>
              <thead className="text-[13px] text-muted"><tr>{['Item', 'BDT', 'USD', 'Share'].map((h, i) => <th key={h} scope="col" className={`py-2 font-medium ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
              <tbody>
                {b.rows.map((r) => <tr key={r.item} className="border-t border-line"><th scope="row" className="py-3 font-medium">{r.item}</th><td className="text-right">{r.bdt}</td><td className="pl-2 text-right">{r.usd}</td><td className="pl-2 text-right text-muted">{r.share}</td></tr>)}
              </tbody>
              <tfoot><tr className="border-t-2 border-ink font-semibold"><th scope="row" className="py-3">Total</th><td className="text-right">{b.total_bdt}</td><td className="pl-2 text-right">{b.total_usd}</td><td /></tr></tfoot>
            </table>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-14 rounded-[26px] bg-stone p-7 md:p-10">
        <h3 className="text-[20px] font-semibold tracking-[-.02em]">{c.funding_title}</h3>
        <div className="mt-6 flex h-5 gap-0.5 overflow-hidden rounded-[6px]" aria-hidden="true">{c.funding.map((f, i) => <span key={f.label} className={colors[i % 3]} style={{ width: `${(number(f.amount) / total) * 100}%` }} />)}</div>
        <dl className="mt-6 flex flex-wrap gap-x-12 gap-y-5">
          {c.funding.map((f, i) => (
            <div key={f.label}>
              <dt className="flex items-center gap-2 text-[15px] text-muted"><span className={`h-3 w-3 rounded-[3px] ${colors[i % 3]}`} />{f.label}</dt>
              <dd className="display mt-1.5 text-[clamp(24px,2.200vw,34px)]">{f.amount}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  )
}
