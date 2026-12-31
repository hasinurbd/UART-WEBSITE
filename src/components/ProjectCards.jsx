import { useState } from 'react'
import { SmartLink } from '../lib/ui'
import Media from './Media'
import { ArrowRight, ArrowUp } from './Icons'

/** Row of project cards; the hovered or focused one widens and the others give way. */
export default function ProjectCards({ items, compact = false, onNavigate }) {
  const [active, setActive] = useState(0)
  return (
    <ul className={compact ? 'flex h-full gap-2' : 'flex flex-col gap-3 md:h-[clamp(420px,40vw,512px)] md:flex-row md:gap-5'}>
      {items.map((p, i) => {
        const on = i === active
        const big = compact ? 'text-[34px]' : 'text-[46px] lg:text-[64px]'
        const small = compact ? 'text-[22px]' : 'text-[46px] md:text-[28px] lg:text-[38px]'
        return (
          <li
            key={p.href}
            onPointerEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            style={{ '--grow': on ? (compact ? 2 : 2.4) : 1 }}
            className={`relative min-w-0 overflow-hidden transition-[flex-grow] duration-[900ms] ease-air ${compact ? 'grow-(--grow) basis-0 rounded-[16px]' : 'h-[340px] shrink-0 rounded-[26px] md:h-auto md:shrink md:grow-(--grow) md:basis-0'}`}
          >
            <SmartLink href={p.href} onClick={onNavigate} className="group absolute inset-0 block w-full text-center text-white">
              {/* Fixed-width artwork: the card is a window onto it, so nothing rescales while it widens */}
              <span className={`absolute top-0 left-1/2 h-full -translate-x-1/2 transition-transform duration-[900ms] ease-air group-hover:scale-[1.02] ${compact ? 'w-[340px]' : 'w-full md:w-[660px]'}`}>
                <Media src={p.image} focus={p.focus} tint={p.tint} mark={false} />
              </span>
              <span className={`absolute inset-0 bg-gradient-to-b from-[#15263c]/45 via-[#15263c]/30 to-[#15120e]/45 transition-opacity duration-700 ${on ? 'opacity-85' : 'opacity-100'}`} />
              {/* Keeps the white text readable on bright pictures */}
              <span className="absolute inset-0 bg-[radial-gradient(ellipse_70%_48%_at_50%_50%,rgb(8_12_20/.66),rgb(8_12_20/.4)_50%,transparent),linear-gradient(to_top,rgb(8_12_20/.6),transparent_38%)]" />
              <span className="absolute inset-x-1 top-1/2 flex -translate-y-1/2 flex-col items-center">
                <span className={`font-semibold tracking-[.1em] uppercase ${compact ? 'text-[10px]' : 'text-[11px]'}`}>{p.status}</span>
                <span className={`display mt-2 block leading-[1.05]! whitespace-nowrap transition-[font-size] duration-[900ms] ease-air [text-shadow:0_1px_18px_rgb(0_0_0/.25)] ${on ? big : small}`}>{p.name}</span>
                <span className={`font-medium ${compact ? 'mt-1 text-[13px]' : 'mt-2 text-[16px]'}`}>{p.year}</span>
                {p.badge && <span className={`rounded-full border border-white/80 px-2.5 py-1 font-semibold tracking-[.08em] uppercase ${compact ? 'mt-3 text-[9px]' : 'mt-4 text-[10px]'}`}>{p.badge}</span>}
              </span>
              {compact ? (
                <span className={`absolute inset-x-0 bottom-5 inline-flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap transition-opacity duration-300 ${on ? 'opacity-100 delay-200' : 'opacity-0'}`}>Explore <ArrowRight /></span>
              ) : (
                <>
                  <span className={`absolute top-6 right-6 text-[20px] transition-opacity duration-500 ${on ? 'opacity-100' : 'opacity-60'}`}><ArrowUp /></span>
                  {/* Fixed width so the lines do not reflow while the card is opening */}
                  <span className={`absolute bottom-7 left-1/2 w-[min(400px,82vw)] -translate-x-1/2 px-4 text-[14px] leading-[1.5] font-medium transition-opacity duration-300 ${on ? 'md:opacity-100 md:delay-300' : 'md:opacity-0'}`}>{p.description}</span>
                </>
              )}
            </SmartLink>
          </li>
        )
      })}
    </ul>
  )
}
