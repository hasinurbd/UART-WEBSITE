import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import Media from '../components/Media'
import VideoPlayer from '../components/VideoPlayer'
import { ArrowUp } from '../components/Icons'

export default function Objective() {
  const c = siteContent.objective
  return (
    <section id="objective" className="shell grid gap-10 pb-24 md:grid-cols-2 md:items-center md:gap-14 md:pb-36">
      <div>
        <Reveal as="h2" className="display text-[clamp(38px,4.4vw,72px)] text-balance">{c.title}</Reveal>
        <Reveal as="p" delay={0.08} amount={0.1} className="mt-6 text-[clamp(16px,1.15vw,18px)] leading-[1.75] text-muted">{c.text}</Reveal>
        {c.link.href && (
          <Reveal delay={0.12} className="mt-7 flex items-center gap-4">
            {c.image && <span className="h-14 w-14 shrink-0"><Media src={c.image} className="object-contain!" /></span>}
            <SmartLink href={c.link.href} className="inline-flex items-center gap-2 text-[15px] font-semibold underline-offset-4 hover:underline">{c.link.label} <ArrowUp /></SmartLink>
          </Reveal>
        )}
      </div>
      <Reveal amount={0.15}><VideoPlayer {...c.video} /></Reveal>
    </section>
  )
}
