import { useState } from 'react'
import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import Media from '../components/Media'
import SectionHead from '../components/SectionHead'
import { ArrowUp } from '../components/Icons'

/** Centered headline over tall cards. Each card opens its entry's page. */
export default function CardGrid({ id, title, text, cards, className = 'pb-28 md:pb-40' }) {
  const four = cards.length === 4
  return (
    <section id={id} className={`shell text-center ${className}`}>
      <SectionHead title={title} text={text} />
      <ul className={`mt-10 grid gap-3 sm:grid-cols-2 md:mt-14 ${four ? 'lg:grid-cols-4' : 'md:grid-cols-3'}`}>
        {cards.map((card, i) => {
          const box = `group relative block aspect-[4/5] w-full overflow-hidden rounded-[26px] text-cream ${four ? 'lg:aspect-[2/3]' : 'md:aspect-[2/3]'}`
          const inner = (
            <>
              <span className="absolute inset-0 transition-transform duration-[1.2s] ease-air group-hover:scale-[1.05]"><Poster src={card.image} tint={card.tint} /></span>
              <span className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/5 to-black/55" />
              {/* Condensed by scaling: the free face has no condensed cut */}
              <span className={`absolute inset-x-[-12%] block scale-x-[.72] font-condensed leading-[1.08] tracking-[-.02em] text-balance ${four ? 'top-[7%] text-[clamp(30px,2.5vw,36px)]' : 'top-[8%] text-[clamp(32px,2.9vw,42px)]'}`}>{card.title}</span>
              <span className="absolute inset-x-6 bottom-7 text-[15px] font-medium">{card.note}</span>
              {card.href && <span className="absolute right-6 bottom-7 text-[18px]"><ArrowUp /></span>}
            </>
          )
          return (
            <Reveal as="li" key={card.href ?? card.title} delay={i * 0.09} amount={0.15}>
              {card.href ? <SmartLink href={card.href} className={`${box} transition-transform duration-500 ease-air hover:scale-[1.02]`}>{inner}</SmartLink> : <div className={box}>{inner}</div>}
            </Reveal>
          )
        })}
      </ul>
    </section>
  )
}

/** Fills the tall card. A wide or square picture is shown whole over a blurred copy of itself instead of being cropped. */
function Poster({ src, tint }) {
  const [wide, setWide] = useState(false)
  return (
    <>
      <Media src={src} tint={tint} onLoad={(e) => setWide(e.currentTarget.naturalWidth > e.currentTarget.naturalHeight * 0.85)} className={wide ? 'scale-150 blur-2xl brightness-75' : ''} />
      {wide && <span className="absolute inset-x-0 top-[56%] -translate-y-1/2 mask-[linear-gradient(transparent,#000_14%,#000_86%,transparent)]"><Media src={src} className="h-auto!" /></span>}
    </>
  )
}
