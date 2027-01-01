import { siteContent } from '../data/siteContent'

const ROTORS = [[22, 22], [78, 22], [22, 78], [78, 78]]

/** Neutral quadcopter glyph, used for placeholders. */
export function DroneMark({ className = '', weight = 10 }) {
  return (
    <svg viewBox="-3 -3 106 106" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round">
      {ROTORS.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="17.5" />)}
      <path d="M35 35 65 65M65 35 35 65" />
    </svg>
  )
}

/** The logo from site_meta.logo_url, or the drone glyph until there is one. */
export function Emblem({ className = '', weight }) {
  const { emblem } = siteContent.brand
  if (emblem) return <img src={emblem} alt="" draggable={false} className={`w-auto object-contain ${className}`} />
  return <DroneMark className={className} weight={weight} />
}

/** The team name in a font that matches the letters of the logo. Size it with font-size. */
export const Lettering = ({ className = '' }) => <span className={`shrink-0 font-logo leading-none font-black whitespace-nowrap ${className}`}>{siteContent.brand.name}</span>

/** The whole logo: badge and full name. The name is drawn in index.html, and any other name is set as text. */
export function FullLogo({ className = '' }) {
  return (
    <span className={`full-logo shrink-0 ${className}`}>
      <Emblem weight={9} />
      {siteContent.brand.fullName === 'UIU Aerial Robotics Team' ? <svg fill="currentColor" aria-hidden="true"><use href="#uart-name" /></svg> : <Lettering className="text-[.7em]" />}
    </span>
  )
}
