import { SmartLink } from '../lib/ui'
import CardIcon from './CardIcon'
import { ArrowRight } from './Icons'
import Media from './Media'
import ProjectCards from './ProjectCards'

const label = 'mb-1.5 pl-2 text-[11px] font-semibold tracking-[.09em] text-muted uppercase'

export default function MegaMenu({ item, onNavigate }) {
  if (item.layout === 'projects') return <Projects {...{ item, onNavigate }} />
  return (
    <div className="flex w-[min(882px,calc(100vw-2rem))] flex-col gap-2">
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${item.cards.length}, minmax(0, 1fr))` }}>
        {item.cards.map((card) => <Card key={card.href + card.title} {...{ card, onNavigate }} />)}
      </div>
      {item.footer.map((card) => (
        <SmartLink key={card.title} href={card.href} onClick={onNavigate} className="group flex w-full items-end justify-between gap-4 rounded-[16px] bg-stone p-4 text-left transition-colors duration-300 hover:bg-mist">
          <span>
            <span className="display block text-[32px]">{card.title}</span>
            {card.text && <span className="mt-2 block text-[14px] font-medium text-muted">{card.text}</span>}
          </span>
          <span className="mb-1 text-[15px]"><ArrowRight /></span>
        </SmartLink>
      ))}
    </div>
  )
}

function Card({ card, onNavigate }) {
  if (card.style === 'story') {
    return (
      <SmartLink href={card.href} onClick={onNavigate} className="group flex h-[264px] w-full flex-col rounded-[16px] bg-stone p-1.5 text-left transition-colors duration-300 hover:bg-mist">
        <span className="block h-[150px] w-full shrink-0 overflow-hidden rounded-[12px]"><span className="block h-full transition-transform duration-700 ease-air group-hover:scale-[1.04]"><Media src={card.image} tint={card.tint} /></span></span>
        <span className="flex min-h-0 flex-1 flex-col p-2.5">
          <span className="line-clamp-2 text-[16px] leading-[1.3] font-semibold">{card.title}</span>
          <span className="mt-auto flex items-center justify-between text-[13px] font-medium text-muted">{card.text}<ArrowRight /></span>
        </span>
      </SmartLink>
    )
  }
  const photo = card.style === 'photo'
  return (
    <SmartLink href={card.href} onClick={onNavigate} className={`group relative flex h-[264px] w-full flex-col overflow-hidden rounded-[16px] p-4 text-left transition-colors duration-300 ${photo ? 'text-white' : 'bg-stone hover:bg-mist'}`}>
      {photo && (
        <span className="absolute inset-0 transition-transform duration-700 ease-air group-hover:scale-[1.04]">
          <Media src={card.image} tint={card.tint} focus={card.focus} />
          <span className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/15 to-transparent" />
        </span>
      )}
      <span className="relative flex items-start justify-between gap-3">
        <span className={`display text-balance ${card.title.length > (photo ? 12 : 18) ? 'text-[24px] leading-[1.08]!' : 'text-[34px] leading-[.95]!'}`}>{card.title}</span>
        <span className="mt-2 text-[15px]"><ArrowRight /></span>
      </span>
      <span className={`relative mt-2.5 block max-w-[28ch] text-[14px] leading-[1.38] font-medium wrap-anywhere ${photo ? '' : 'text-muted'}`}>{card.text}</span>
      {!photo && <CardIcon title={card.title} className="mt-auto h-14 w-14 origin-bottom-left text-accent transition-transform duration-500 ease-air group-hover:-rotate-6 group-hover:scale-110" />}
    </SmartLink>
  )
}

function Projects({ item, onNavigate }) {
  return (
    <div className="grid w-[min(1008px,calc(100vw-2rem))] grid-cols-[2fr_1fr] gap-2">
      <div>
        <p className={label}>{item.label}</p>
        <div className="h-[266px]"><ProjectCards compact items={item.projects.slice(0, 3)} onNavigate={onNavigate} /></div>
      </div>
      <div className="flex flex-col">
        <p className={label}>{item.all.label}</p>
        <SmartLink href={item.all.href} onClick={onNavigate} className="group flex flex-1 flex-col justify-between rounded-[16px] bg-stone p-5 text-left transition-colors duration-300 hover:bg-mist">
          <span>
            <span className="display block text-[34px]">{item.all.title}</span>
            <span className="mt-2 block text-[14px] leading-[1.45] font-medium text-muted">{item.all.text}</span>
          </span>
          <span className="flex items-end justify-between">
            <CardIcon title={item.all.title} className="h-14 w-14 origin-bottom-left text-accent transition-transform duration-500 ease-air group-hover:-rotate-6 group-hover:scale-110" />
            <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-[13px]"><ArrowRight /></span>
          </span>
        </SmartLink>
      </div>
    </div>
  )
}
