import { Reveal } from '../lib/motion'

/** The team's milestones, in order. */
export default function Timeline({ title, items }) {
  if (!items.length) return null
  return (
    <section id="timeline" className="shell pb-28 md:pb-44">
      <Reveal as="h2" className="display text-[clamp(42px,5vw,88px)]">{title}</Reveal>
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 lg:grid-cols-3">
        {items.map((t, i) => (
          <Reveal as="li" key={t.title + t.date} delay={(i % 3) * 0.07} amount={0.15} className="flex flex-col rounded-[26px] bg-stone p-7">
            <p className="text-[15px] font-semibold text-accent">{t.date}</p>
            <h3 className="display mt-3 text-[clamp(26px,2.300vw,34px)]">{t.title}</h3>
            <p className="mt-4 text-[15px] leading-[1.6] text-muted">{t.description}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  )
}
