import { Reveal } from '../lib/motion'
import { SmartLink } from '../lib/ui'
import Media from './Media'

/** Picture grid of articles or news. Each card opens its own page. */
export default function StoryGrid({ items, className = '', columns = 'lg:grid-cols-4' }) {
  return (
    <ul className={`grid gap-x-3 gap-y-9 sm:grid-cols-2 ${columns} ${className}`}>
      {items.map((s, i) => (
        <Reveal as="li" key={s.href} delay={(i % 4) * 0.07} amount={0.1}>
          <SmartLink href={s.href} className="group block w-full text-left">
            <span className="block aspect-[3/2] overflow-hidden rounded-[20px] bg-stone">
              <span className="block h-full transition-transform duration-[1.2s] ease-air group-hover:scale-[1.05]"><Media src={s.image} tint={s.tint} /></span>
            </span>
            <span className="mt-4 block text-[13px] text-muted">{[s.category, s.note].filter(Boolean).join(', ')}</span>
            <span className="mt-1.5 block text-[17px] leading-[1.35] font-semibold text-balance underline-offset-4 group-hover:underline">{s.title}</span>
          </SmartLink>
        </Reveal>
      ))}
    </ul>
  )
}
