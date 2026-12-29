import { useContext } from 'react'
import { Reveal } from '../lib/motion'
import { PageContext } from '../lib/ui'

/** Centered section headline with an optional line below it. */
export default function SectionHead({ title, text }) {
  const onPage = useContext(PageContext)
  return (
    <div className="text-center">
      <Reveal as={onPage ? 'h1' : 'h2'} className="display mx-auto max-w-[14em] text-[clamp(42px,5.4vw,98px)] text-balance">{title}</Reveal>
      {text && <Reveal as="p" delay={0.08} className="mx-auto mt-5 max-w-[36em] text-[clamp(16px,1.3vw,19px)] leading-[1.6] text-balance text-muted">{text}</Reveal>}
    </div>
  )
}
