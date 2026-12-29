import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import Media from '../components/Media'
import PersonLinks from '../components/PersonLinks'
import SectionHead from '../components/SectionHead'

export default function Advisors() {
  const c = siteContent.advisors
  return (
    <section id="advisors" className="shell pb-28 md:pb-40">
      <SectionHead title={c.title} text={c.text} />
      <ul className="mt-10 grid gap-x-3 gap-y-10 sm:grid-cols-2 md:mt-14 lg:grid-cols-4">
        {c.people.map((a, i) => (
          <Reveal as="li" key={a.name} delay={(i % 4) * 0.08} amount={0.15} className="group flex flex-col">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[26px]">
              <div className="h-full transition-transform duration-[1.2s] ease-air group-hover:scale-[1.05]"><Media src={a.image} alt={a.name} tint={a.tint} focus="50% 20%" /></div>
              <span className="absolute bottom-4 left-4 rounded-full bg-white px-3 py-1.5 text-[13px] leading-none font-semibold text-[#040819]">{a.role}</span>
            </div>
            <h3 className="mt-5 text-[20px] leading-[1.25] font-semibold tracking-[-.02em]">{a.name}</h3>
            <p className="mt-1 text-[15px] font-medium text-accent">{a.position}</p>
            <p className="mt-3 text-[15px] leading-[1.6] text-muted">{a.bio}</p>
            <PersonLinks {...a} />
          </Reveal>
        ))}
      </ul>
    </section>
  )
}
