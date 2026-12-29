import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import Media from '../components/Media'

export default function Engineering() {
  const c = siteContent.engineering
  return (
    <section id="engineering" className="shell pt-20 pb-24 md:pt-28 md:pb-36">
      <Reveal as="h2" className="display text-[clamp(42px,5vw,88px)] text-balance">{c.title}</Reveal>
      <div className="mt-10 grid gap-10 md:mt-14 md:grid-cols-2 md:gap-14">
        <div className="md:sticky md:top-28 md:self-start">
          <Reveal amount={0.15} className="aspect-[16/9] overflow-hidden rounded-[26px]"><Media src={c.image} alt={`${c.subtitle}: drone model`} /></Reveal>
          <Reveal as="p" delay={0.08} className="mt-7 text-[clamp(16px,1.15vw,18px)] leading-[1.75] text-muted">{c.text}</Reveal>
        </div>
        <ul>
          {c.points.map((p, i) => (
            <Reveal as="li" key={p} delay={i * 0.05} className="border-t border-line py-5 text-[clamp(17px,1.35vw,20px)] leading-[1.5] font-medium last:border-b">{p}</Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
